from datetime import date, datetime, timezone
from time import perf_counter

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import FiniteFloat

from database import loans_collection, users_collection, verifications_collection
from routes.loan_routes import get_current_user_id
from utils.ai_verification import prepare_image, run_ai_review
from utils.cloudinary_helper import upload_to_cloudinary

router = APIRouter(prefix="/api/verification", tags=["Verification"])


@router.post("/submit", status_code=status.HTTP_201_CREATED)
def submit_verification(
    loan_id: str = Form(...),
    store_name: str = Form(...),
    bill_number: str = Form(...),
    purchase_date: date = Form(...),
    amount_utilized: FiniteFloat = Form(..., gt=0),
    description: str | None = Form(None),
    bill_file: UploadFile = File(...),
    asset_file: UploadFile = File(...),
    current_user_id: str = Depends(get_current_user_id)
):
    if not users_collection.find_one({"email": current_user_id}):
        raise HTTPException(status_code=404, detail="User not found.")
    loan = loans_collection.find_one({"loan_id": loan_id, "user_id": current_user_id})
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found for this account.")
    loan_purpose = (loan.get("purpose") or loan.get("scheme_name") or "").strip()
    bill_image = prepare_image(bill_file, "Invoice")
    asset_image = prepare_image(asset_file, "Asset photo")

    submission = {
        "user_id": current_user_id,
        "loan_id": loan_id,
        "store_name": store_name,
        "bill_number": bill_number,
        "purchase_date": purchase_date.isoformat(),
        "amount_utilized": amount_utilized,
        "description": description,
        "status": "Pending",
    }
    review_started = perf_counter()
    ai_review = run_ai_review(submission, loan_purpose, bill_image, asset_image)
    ai_review["duration_seconds"] = round(perf_counter() - review_started, 2)
    submission.update(
        ai_review=ai_review,
        bill_image_path=upload_to_cloudinary(bill_file),
        asset_image_path=upload_to_cloudinary(asset_file),
        submitted_at=datetime.now(timezone.utc),
    )
    result = verifications_collection.insert_one(submission)

    return {
        "message": "Proofs submitted for officer or admin review.",
        "submission_id": str(result.inserted_id),
        "ai_status": ai_review["status"],
    }


@router.get("/my-submissions")
def get_my_submissions(current_user_id: str = Depends(get_current_user_id)):
    submissions = list(verifications_collection.find({"user_id": current_user_id}))
    
    for sub in submissions:
        sub["_id"] = str(sub["_id"])
        
    return {"submissions": submissions}
