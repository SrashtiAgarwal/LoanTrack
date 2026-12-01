import React, { useState, useEffect, useRef } from "react";
import { API_BASE_URL } from '../api';
import { AiVerificationBadge } from './AiVerification';

const SubmitVerification = () => {
  const [loans, setLoans] = useState([]);
  const [formData, setFormData] = useState({
    loan_id: "",
    store_name: "",
    bill_number: "",
    purchase_date: "",
    amount_utilized: "",
    description: "",
  });
  
  const [billFile, setBillFile] = useState(null);
  const [assetFile, setAssetFile] = useState(null);

  // Webcam states
  const [activeCamera, setActiveCamera] = useState(null); // 'bill' ya 'asset'
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        const token = localStorage.getItem("access_token");
        const response = await fetch(`${API_BASE_URL}/api/loans/my-loans`, {
          headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await response.json();
        if (response.ok) {
          setLoans(data.loans || []);
        }
      } catch (err) {
        console.error("Failed to load loans", err);
      }
    };
    fetchLoans();
  }, []);

  useEffect(() => {
    if (!stream) return;
    if (videoRef.current) videoRef.current.srcObject = stream;
    return () => stream.getTracks().forEach((track) => track.stop());
  }, [stream]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Start Laptop Webcam
  const startCamera = async (type) => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setActiveCamera(type);
      setStream(mediaStream);
    } catch {
      alert("Camera access denied or not available!");
      setActiveCamera(null);
    }
  };

  // Stop Webcam
  const stopCamera = () => {
    setStream(null);
    setActiveCamera(null);
  };

  // Capture Photo from Video Feed
  const capturePhoto = (type) => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `${type}_capture.jpg`, { type: "image/jpeg" });
      if (type === "bill") {
        setBillFile(file);
      } else {
        setAssetFile(file);
      }
      stopCamera();
    }, "image/jpeg", 0.92);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError("");
    if (!billFile || !assetFile) {
      setError("Attach both an invoice image and an asset photo.");
      return;
    }
    setLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      
      const formPayload = new FormData();
      formPayload.append("loan_id", formData.loan_id);
      formPayload.append("store_name", formData.store_name);
      formPayload.append("bill_number", formData.bill_number);
      formPayload.append("purchase_date", formData.purchase_date);
      formPayload.append("amount_utilized", formData.amount_utilized);
      formPayload.append("description", formData.description);
      
      formPayload.append("bill_file", billFile);
      formPayload.append("asset_file", assetFile);

      const response = await fetch(`${API_BASE_URL}/api/verification/submit`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formPayload,
      });

      const data = await response.json();

      if (!response.ok) {
        const detail = Array.isArray(data.detail) ? data.detail[0]?.msg : data.detail;
        throw new Error(detail || "Failed to submit verification");
      }

      setMessage({ text: data.message, aiStatus: data.ai_status });
      setFormData({
        loan_id: "",
        store_name: "",
        bill_number: "",
        purchase_date: "",
        amount_utilized: "",
        description: "",
      });
      setBillFile(null);
      setAssetFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white shadow-md rounded-lg border border-gray-200 mt-6 mb-12">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Submit Asset Verification</h2>

      {message && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded bg-green-50 p-3 text-green-800" role="status">
          {message.text} <AiVerificationBadge status={message.aiStatus} />
        </div>
      )}
      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Loan Select Dropdown */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Loan</label>
          <select
            name="loan_id"
            value={formData.loan_id}
            onChange={handleChange}
            required
            className="w-full p-2.5 border border-gray-300 rounded-md bg-white text-gray-800 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">-- Choose your loan --</option>
            {loans.map((loan) => (
              <option key={loan._id} value={loan.loan_id}>
                {loan.loan_id} - {loan.purpose || loan.scheme_name} (₹{loan.amount ?? loan.sanctioned_amount})
              </option>
            ))}
          </select>
        </div>

        {/* Store Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Store / Vendor Name</label>
          <input
            type="text"
            name="store_name"
            value={formData.store_name}
            onChange={handleChange}
            required
            placeholder="e.g. Agarwal Machinery Store"
            className="w-full p-2.5 border border-gray-300 rounded-md"
          />
        </div>

        {/* Bill Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bill / Invoice Number</label>
          <input
            type="text"
            name="bill_number"
            value={formData.bill_number}
            onChange={handleChange}
            required
            placeholder="e.g. INV-98234"
            className="w-full p-2.5 border border-gray-300 rounded-md"
          />
        </div>

        {/* Purchase Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Date</label>
          <input
            type="date"
            name="purchase_date"
            value={formData.purchase_date}
            onChange={handleChange}
            required
            className="w-full p-2.5 border border-gray-300 rounded-md"
          />
        </div>

        {/* Amount Utilized */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount Utilized (₹)</label>
          <input
            type="number"
            name="amount_utilized"
            min="0.01"
            step="0.01"
            value={formData.amount_utilized}
            onChange={handleChange}
            required
            placeholder="e.g. 45000"
            className="w-full p-2.5 border border-gray-300 rounded-md"
          />
        </div>

        {/* Webcam Modal / Box */}
        {activeCamera && (
          <div className="p-4 border rounded-md bg-gray-900 text-center space-y-3">
            <h3 className="text-white font-semibold">Capturing {activeCamera === 'bill' ? 'Bill / Invoice' : 'Asset Photo'}</h3>
            <video ref={videoRef} autoPlay playsInline className="w-full max-h-64 mx-auto rounded"></video>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => capturePhoto(activeCamera)}
                className="bg-green-600 text-white px-4 py-2 rounded font-semibold hover:bg-green-700"
              >
                Capture Photo
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="bg-red-600 text-white px-4 py-2 rounded font-semibold hover:bg-red-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {[
            { type: 'bill', label: 'Bill or invoice image', file: billFile, setFile: setBillFile },
            { type: 'asset', label: 'Asset photo', file: assetFile, setFile: setAssetFile },
          ].map(({ type, label, file, setFile }) => (
            <div key={type} className="space-y-2 rounded-md border bg-gray-50 p-4">
              <label htmlFor={`${type}-file`} className="block text-sm font-semibold text-gray-700">{label}</label>
              <input
                id={`${type}-file`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const selected = event.target.files[0];
                  if (selected) setFile(selected);
                  event.target.value = '';
                }}
                className="block w-full text-sm file:mr-2 file:rounded file:bg-blue-100 file:px-3 file:py-1.5 file:text-blue-800"
              />
              <button
                type="button"
                disabled={!!activeCamera}
                onClick={() => startCamera(type)}
                className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Use camera
              </button>
              {file && <p className="break-words text-sm text-green-700">Attached {file.name}</p>}
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-600">Both images are required. JPG, PNG, or WebP, up to 10 MB each.</p>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Write short details about the purchase..."
            className="w-full p-2.5 border border-gray-300 rounded-md"
            rows="3"
          ></textarea>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white p-3 rounded-md hover:bg-blue-700 transition-colors font-semibold text-base shadow-sm"
        >
          {loading ? "Checking your proofs…" : "Submit Verification with Proofs"}
        </button>
      </form>
    </div>
  );
};

export default SubmitVerification;
