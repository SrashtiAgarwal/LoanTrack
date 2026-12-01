from fastapi import APIRouter, HTTPException, status, Depends, Query
from fastapi.security import HTTPBearer
from database import users_collection, loans_collection, verifications_collection
from routes.loan_routes import get_current_user_id
from models.loan_model import LoanModel
from models.user_model import RegisterModel
from utils.security import hash_password
from datetime import datetime
from bson import ObjectId
from typing import Optional

router = APIRouter(prefix="/api/admin", tags=["Admin Portal"])

security = HTTPBearer()

# Helper: Ensure logged-in user is an Admin
def get_current_admin(current_user_id: str = Depends(get_current_user_id)):
    user = users_collection.find_one({"email": current_user_id})
    if not user or user.get("role") != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied! Admin privileges required."
        )
    return current_user_id

# Auto-seed default admin if no Admin exists in the database
def ensure_default_admin():
    try:
        admin_count = users_collection.count_documents({"role": "Admin"})
        if admin_count == 0:
            default_admin = {
                "name": "Super Admin",
                "email": "admin@loantrack.com",
                "phone": "9876543210",
                "password": hash_password("Admin@123"),
                "is_verified": True,
                "status": "Active",
                "role": "Admin",
                "created_at": datetime.utcnow()
            }
            users_collection.insert_one(default_admin)
            print(">>> [ADMIN SETUP] Default Admin account created: admin@loantrack.com / Admin@123")
    except Exception as e:
        print(">>> [ADMIN SETUP ERROR]", e)

# 0. Manual seed / reset trigger endpoint (Publicly callable or admin protected)
@router.post("/seed-default-admin")
def seed_admin_endpoint():
    ensure_default_admin()
    return {"message": "Admin seed check complete. Default credentials: admin@loantrack.com / Admin@123"}

# 1. Admin Dashboard KPIs & System Overview
@router.get("/dashboard-stats")
def get_admin_dashboard_stats(admin_email: str = Depends(get_current_admin)):
    total_loans = loans_collection.count_documents({})
    total_beneficiaries = users_collection.count_documents({"role": "Beneficiary"})
    total_officers = users_collection.count_documents({"role": "Officer"})
    total_admins = users_collection.count_documents({"role": "Admin"})

    pending_reviews = verifications_collection.count_documents({"status": "Pending"})
    approved_count = verifications_collection.count_documents({"status": "Approved"})
    rejected_count = verifications_collection.count_documents({"status": "Rejected"})
    total_audited = approved_count + rejected_count

    approval_rate = round((approved_count / total_audited * 100), 1) if total_audited > 0 else 0.0

    # Calculate Total Disbursed Volume
    pipeline = [{"$group": {"_id": None, "totalAmount": {"$sum": "$amount"}}}]
    disbursed_res = list(loans_collection.aggregate(pipeline))
    total_disbursed = disbursed_res[0]["totalAmount"] if disbursed_res else 0

    # Officer Performance Metrics
    officers = list(users_collection.find({"role": "Officer"}))
    officer_performance = []
    for off in officers:
        off_name = off.get("name", "Officer")
        # Find reviews matching officer name or email
        reviews_done = verifications_collection.count_documents({
            "$or": [{"reviewed_by": off_name}, {"reviewed_by": off.get("email")}]
        })
        approvals = verifications_collection.count_documents({
            "$and": [
                {"$or": [{"reviewed_by": off_name}, {"reviewed_by": off.get("email")}]},
                {"status": "Approved"}
            ]
        })
        rejections = verifications_collection.count_documents({
            "$and": [
                {"$or": [{"reviewed_by": off_name}, {"reviewed_by": off.get("email")}]},
                {"status": "Rejected"}
            ]
        })
        officer_performance.append({
            "name": off_name,
            "email": off.get("email"),
            "phone": off.get("phone", "N/A"),
            "status": off.get("status", "Active"),
            "reviews_done": reviews_done,
            "approvals": approvals,
            "rejections": rejections,
        })

    # Recent Platform Activity Feed
    recent_verifications = list(
        verifications_collection.find({}).sort("submitted_at", -1).limit(5)
    )
    for v in recent_verifications:
        v["_id"] = str(v["_id"])
        user = users_collection.find_one({"email": v.get("user_id")})
        v["user_name"] = user.get("name") if user else v.get("user_id")

    recent_loans = list(loans_collection.find({}).sort("created_at", -1).limit(5))
    for l in recent_loans:
        l["_id"] = str(l["_id"])
        user = users_collection.find_one({"email": l.get("user_id")})
        l["user_name"] = user.get("name") if user else l.get("user_id")

    return {
        "total_loans": total_loans,
        "total_disbursed": total_disbursed,
        "total_beneficiaries": total_beneficiaries,
        "total_officers": total_officers,
        "total_admins": total_admins,
        "pending_reviews": pending_reviews,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "total_audited": total_audited,
        "approval_rate": approval_rate,
        "officer_performance": officer_performance,
        "recent_verifications": recent_verifications,
        "recent_loans": recent_loans
    }

# ========================================================
# 2. OFFICER MANAGEMENT (Superpower: Add & Control Officers)
# ========================================================

@router.get("/officers")
def get_all_officers(admin_email: str = Depends(get_current_admin)):
    officers = list(users_collection.find({"role": "Officer"}))
    for off in officers:
        off["_id"] = str(off["_id"])
        off.pop("password", None)
        off.pop("email_otp", None)
        off.pop("otp_expiry", None)

        off_name = off.get("name", "")
        off_email = off.get("email", "")

        # Compute reviews handled
        reviews_count = verifications_collection.count_documents({
            "$or": [{"reviewed_by": off_name}, {"reviewed_by": off_email}]
        })
        approvals_count = verifications_collection.count_documents({
            "$and": [
                {"$or": [{"reviewed_by": off_name}, {"reviewed_by": off_email}]},
                {"status": "Approved"}
            ]
        })
        rejections_count = verifications_collection.count_documents({
            "$and": [
                {"$or": [{"reviewed_by": off_name}, {"reviewed_by": off_email}]},
                {"status": "Rejected"}
            ]
        })

        off["reviews_count"] = reviews_count
        off["approvals_count"] = approvals_count
        off["rejections_count"] = rejections_count
        if "status" not in off:
            off["status"] = "Active"

    return {"officers": officers}

@router.post("/officers", status_code=status.HTTP_201_CREATED)
def create_officer_by_admin(officer: RegisterModel, admin_email: str = Depends(get_current_admin)):
    existing_user = users_collection.find_one({"email": officer.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists!"
        )

    hashed_password = hash_password(officer.password)

    officer_doc = {
        "name": officer.name,
        "email": officer.email,
        "phone": officer.phone,
        "password": hashed_password,
        "role": "Officer",
        "is_verified": True,
        "status": "Active",
        "created_by": admin_email,
        "created_at": datetime.utcnow()
    }

    result = users_collection.insert_one(officer_doc)

    return {
        "message": f"Officer '{officer.name}' added successfully!",
        "officer_id": str(result.inserted_id)
    }

@router.patch("/officers/{officer_id}/status")
def toggle_officer_status(officer_id: str, payload: dict, admin_email: str = Depends(get_current_admin)):
    new_status = payload.get("status")
    if new_status not in ["Active", "Inactive"]:
        raise HTTPException(status_code=400, detail="Status must be either 'Active' or 'Inactive'")

    try:
        query = {"_id": ObjectId(officer_id)}
    except Exception:
        query = {"email": officer_id}

    officer = users_collection.find_one(query)
    if not officer:
        raise HTTPException(status_code=404, detail="Officer not found")

    users_collection.update_one(query, {"$set": {"status": new_status}})
    return {"message": f"Officer status changed to '{new_status}' successfully"}

@router.delete("/officers/{officer_id}")
def delete_officer(officer_id: str, admin_email: str = Depends(get_current_admin)):
    try:
        query = {"_id": ObjectId(officer_id), "role": "Officer"}
    except Exception:
        query = {"email": officer_id, "role": "Officer"}

    res = users_collection.delete_one(query)
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Officer not found or already deleted")

    return {"message": "Officer account deleted successfully"}

# ========================================================
# 3. GLOBAL USER DIRECTORY & ACCESS CONTROL
# ========================================================

@router.get("/users")
def get_all_users(
    role: Optional[str] = None,
    search: Optional[str] = None,
    admin_email: str = Depends(get_current_admin)
):
    query = {}
    if role and role != "All":
        query["role"] = role
    if search:
        search_regex = {"$regex": search, "$options": "i"}
        query["$or"] = [
            {"name": search_regex},
            {"email": search_regex},
            {"phone": search_regex}
        ]

    users = list(users_collection.find(query))
    for u in users:
        u["_id"] = str(u["_id"])
        u.pop("password", None)
        u.pop("email_otp", None)
        u.pop("otp_expiry", None)
        if "status" not in u:
            u["status"] = "Active"

    return {"users": users}

@router.patch("/users/{user_id}/role")
def change_user_role(user_id: str, payload: dict, admin_email: str = Depends(get_current_admin)):
    new_role = payload.get("role")
    if new_role not in ["Beneficiary", "Officer", "Admin"]:
        raise HTTPException(status_code=400, detail="Invalid role specified")

    try:
        query = {"_id": ObjectId(user_id)}
    except Exception:
        query = {"email": user_id}

    user = users_collection.find_one(query)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.get("email") == admin_email and new_role != "Admin":
        raise HTTPException(status_code=400, detail="Cannot demote yourself from Admin role")

    users_collection.update_one(query, {"$set": {"role": new_role}})
    return {"message": f"User role updated to '{new_role}' successfully"}

@router.delete("/users/{user_id}")
def delete_user(user_id: str, admin_email: str = Depends(get_current_admin)):
    try:
        query = {"_id": ObjectId(user_id)}
    except Exception:
        query = {"email": user_id}

    user = users_collection.find_one(query)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.get("email") == admin_email:
        raise HTTPException(status_code=400, detail="You cannot delete your own admin account")

    users_collection.delete_one(query)
    return {"message": "User deleted successfully"}

# ========================================================
# 4. LOANS MANAGEMENT (Same power as Officer + Delete/Sanction)
# ========================================================

@router.get("/loans")
def get_all_loans_admin(admin_email: str = Depends(get_current_admin)):
    loans = list(loans_collection.find({}))
    for loan in loans:
        loan["_id"] = str(loan["_id"])
        user = users_collection.find_one({"email": loan.get("user_id")})
        if user:
            loan["user_name"] = user.get("name")
            loan["user_phone"] = user.get("phone", "N/A")
        else:
            loan["user_name"] = loan.get("user_id")
            loan["user_phone"] = "N/A"
    return {"loans": loans}

@router.post("/loans", status_code=status.HTTP_201_CREATED)
def sanction_loan_by_admin(loan: LoanModel, admin_email: str = Depends(get_current_admin)):
    user = users_collection.find_one({"email": loan.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Beneficiary user with this email does not exist!")

    existing_loan = loans_collection.find_one({"loan_id": loan.loan_id})
    if existing_loan:
        raise HTTPException(status_code=400, detail="Loan ID already exists!")

    loan_dict = loan.dict()
    loan_dict["sanctioned_by"] = admin_email
    loan_dict["sanctioned_role"] = "Admin"
    result = loans_collection.insert_one(loan_dict)

    return {
        "message": "Loan sanctioned and issued successfully by Super Admin!",
        "loan_id": str(result.inserted_id)
    }

@router.delete("/loans/{loan_id}")
def delete_loan(loan_id: str, admin_email: str = Depends(get_current_admin)):
    try:
        query = {"_id": ObjectId(loan_id)}
    except Exception:
        query = {"loan_id": loan_id}

    res = loans_collection.delete_one(query)
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Loan not found or already deleted")

    return {"message": "Loan record removed successfully"}

# ========================================================
# 5. BENEFICIARIES MANAGEMENT (Same power as Officer)
# ========================================================

@router.get("/beneficiaries")
def get_all_beneficiaries_admin(admin_email: str = Depends(get_current_admin)):
    beneficiaries = list(users_collection.find({"role": "Beneficiary"}))
    for b in beneficiaries:
        b["_id"] = str(b["_id"])
        b.pop("password", None)
        b.pop("email_otp", None)
        b.pop("otp_expiry", None)

        # Count loans associated with this beneficiary
        loan_count = loans_collection.count_documents({"user_id": b.get("email")})
        b["loan_count"] = loan_count
    return {"beneficiaries": beneficiaries}

@router.post("/beneficiaries", status_code=status.HTTP_201_CREATED)
def register_beneficiary_by_admin(user: RegisterModel, admin_email: str = Depends(get_current_admin)):
    existing_user = users_collection.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered!"
        )

    hashed_password = hash_password(user.password)

    user_dict = {
        "name": user.name,
        "email": user.email,
        "phone": user.phone,
        "password": hashed_password,
        "is_verified": True,
        "status": "Active",
        "role": "Beneficiary",
        "created_by": admin_email,
        "created_at": datetime.utcnow()
    }

    result = users_collection.insert_one(user_dict)

    return {
        "message": "Beneficiary registered successfully by Admin!",
        "user_id": str(result.inserted_id)
    }

# ========================================================
# 6. VERIFICATION AUDITS (Same power as Officer: Review, Approve, Reject)
# ========================================================

@router.get("/pending-reviews")
def get_admin_pending_reviews(admin_email: str = Depends(get_current_admin)):
    submissions = list(verifications_collection.find({"status": "Pending"}))
    for sub in submissions:
        sub["_id"] = str(sub["_id"])
        user = users_collection.find_one({"email": sub.get("user_id")})
        if user:
            sub["user_name"] = user.get("name")
            sub["user_phone"] = user.get("phone", "N/A")
        else:
            sub["user_name"] = sub.get("user_id")
            sub["user_phone"] = "N/A"
    return {"submissions": submissions}

@router.post("/verification-action/{sub_id}")
def admin_verification_action(sub_id: str, action_data: dict, admin_email: str = Depends(get_current_admin)):
    new_status = action_data.get("status")
    remark = action_data.get("remark", "")

    if new_status not in ["Approved", "Rejected"]:
        raise HTTPException(status_code=400, detail="Invalid status action! Must be Approved or Rejected.")

    try:
        object_id = ObjectId(sub_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid submission ID format!")

    admin_user = users_collection.find_one({"email": admin_email})
    admin_name = admin_user.get("name") if admin_user else "Super Admin"

    result = verifications_collection.update_one(
        {"_id": object_id},
        {
            "$set": {
                "status": new_status,
                "reviewed_by": admin_name,
                "reviewed_by_role": "Admin",
                "reviewed_at": datetime.utcnow(),
                "officer_remark": remark
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Submission not found!")

    return {"message": f"Verification successfully {new_status.lower()} by Admin!"}

@router.get("/verified-applications")
def get_admin_verified_applications(admin_email: str = Depends(get_current_admin)):
    submissions = list(verifications_collection.find({"status": "Approved"}))
    for sub in submissions:
        sub["_id"] = str(sub["_id"])
        user = users_collection.find_one({"email": sub.get("user_id")})
        if user:
            sub["user_name"] = user.get("name")
            sub["user_phone"] = user.get("phone", "N/A")
        else:
            sub["user_name"] = sub.get("user_id")
            sub["user_phone"] = "N/A"
    return {"submissions": submissions}

@router.get("/rejected-applications")
def get_admin_rejected_applications(admin_email: str = Depends(get_current_admin)):
    submissions = list(verifications_collection.find({"status": "Rejected"}))
    for sub in submissions:
        sub["_id"] = str(sub["_id"])
        user = users_collection.find_one({"email": sub.get("user_id")})
        if user:
            sub["user_name"] = user.get("name")
            sub["user_phone"] = user.get("phone", "N/A")
        else:
            sub["user_name"] = sub.get("user_id")
            sub["user_phone"] = "N/A"
    return {"submissions": submissions}

# ========================================================
# 7. SYSTEM AUDIT LOGS & ACTIVITY TRAIL
# ========================================================

@router.get("/audit-logs")
def get_system_audit_logs(admin_email: str = Depends(get_current_admin)):
    logs = []

    # 1. Verification reviews logs
    reviewed = list(verifications_collection.find({"status": {"$in": ["Approved", "Rejected"]}}).sort("reviewed_at", -1).limit(50))
    for r in reviewed:
        user = users_collection.find_one({"email": r.get("user_id")})
        logs.append({
            "type": "VERIFICATION_AUDIT",
            "action": f"Application {r.get('status')}",
            "status": r.get("status"),
            "actor": r.get("reviewed_by", "Officer"),
            "actor_role": r.get("reviewed_by_role", "Officer"),
            "target": f"Loan {r.get('loan_id')} ({user.get('name') if user else r.get('user_id')})",
            "details": r.get("officer_remark") or f"Amount: ₹{r.get('amount_utilized', 0):,}",
            "timestamp": r.get("reviewed_at") or r.get("submitted_at")
        })

    # 2. Sanctioned loans logs
    loans = list(loans_collection.find({}).sort("created_at", -1).limit(30))
    for l in loans:
        logs.append({
            "type": "LOAN_SANCTIONED",
            "action": "New Loan Sanctioned",
            "status": "Active",
            "actor": l.get("sanctioned_by", "Officer"),
            "actor_role": l.get("sanctioned_role", "Officer"),
            "target": f"Loan {l.get('loan_id')}",
            "details": f"Beneficiary: {l.get('user_id')} | Amount: ₹{l.get('amount', 0):,} | Purpose: {l.get('purpose')}",
            "timestamp": l.get("created_at")
        })

    # 3. User onboarding logs
    users = list(users_collection.find({}).sort("created_at", -1).limit(30))
    for u in users:
        logs.append({
            "type": "USER_ONBOARDED",
            "action": f"New {u.get('role')} Added",
            "status": "Verified" if u.get("is_verified") else "Pending",
            "actor": u.get("created_by", "Self Registration"),
            "actor_role": "Admin" if u.get("created_by") else "System",
            "target": f"{u.get('name')} ({u.get('role')})",
            "details": f"Email: {u.get('email')} | Phone: {u.get('phone', 'N/A')}",
            "timestamp": u.get("created_at") or datetime.utcnow()
        })

    # Sort all events chronologically descending
    def get_time(item):
        t = item.get("timestamp")
        if isinstance(t, datetime):
            return t
        try:
            return datetime.fromisoformat(str(t))
        except Exception:
            return datetime.min

    logs.sort(key=get_time, reverse=True)
    return {"logs": logs[:60]}

# ========================================================
# 8. FINANCIAL & PORTFOLIO ANALYTICS
# ========================================================

@router.get("/analytics")
def get_system_analytics(admin_email: str = Depends(get_current_admin)):
    loans = list(loans_collection.find({}))
    total_amount = sum(float(l.get("amount", 0)) for l in loans)
    avg_amount = round(total_amount / len(loans), 2) if loans else 0
    max_amount = max([float(l.get("amount", 0)) for l in loans], default=0)
    min_amount = min([float(l.get("amount", 0)) for l in loans], default=0)

    # Purpose breakdown
    purpose_map = {}
    for l in loans:
        p = l.get("purpose", "Other") or "General"
        if p not in purpose_map:
            purpose_map[p] = {"count": 0, "total_amount": 0}
        purpose_map[p]["count"] += 1
        purpose_map[p]["total_amount"] += float(l.get("amount", 0))

    purpose_breakdown = [
        {"purpose": k, "count": v["count"], "total_amount": v["total_amount"]}
        for k, v in purpose_map.items()
    ]

    # Audit stats breakdown
    pending = verifications_collection.count_documents({"status": "Pending"})
    approved = verifications_collection.count_documents({"status": "Approved"})
    rejected = verifications_collection.count_documents({"status": "Rejected"})

    return {
        "summary": {
            "total_loans": len(loans),
            "total_disbursed": total_amount,
            "average_loan_amount": avg_amount,
            "max_loan_amount": max_amount,
            "min_loan_amount": min_amount
        },
        "purpose_breakdown": purpose_breakdown,
        "verification_breakdown": {
            "pending": pending,
            "approved": approved,
            "rejected": rejected,
            "total": pending + approved + rejected
        }
    }

