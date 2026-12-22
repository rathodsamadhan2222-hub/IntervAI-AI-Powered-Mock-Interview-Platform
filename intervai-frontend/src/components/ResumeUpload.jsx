import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import api from '../services/api';

export default function ResumeUpload({ onUploadSuccess }) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateAndUpload = async (file) => {
    if (!file) return;

    // Validation checks
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    const isDocx = file.name.endsWith('.docx');
    const isPdf = file.name.endsWith('.pdf');
    
    if (!allowedTypes.includes(file.type) && !isDocx && !isPdf) {
      setError("Invalid file type. Please upload a PDF or DOCX file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File size exceeds the 5MB limit.");
      return;
    }

    setError(null);
    setUploading(true);
    setProgress(0);
    setSuccess(false);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 150);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api.post("/resume/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      clearInterval(progressInterval);
      setProgress(100);
      setSuccess(true);
      setTimeout(() => {
        setUploading(false);
        if (onUploadSuccess) onUploadSuccess(response.data);
      }, 600);
    } catch (err) {
      clearInterval(progressInterval);
      setUploading(false);
      const errMsg = err.response?.data?.detail || "Upload failed. Please check backend connections.";
      setError(errMsg);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndUpload(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndUpload(e.target.files[0]);
    }
  };

  const triggerInput = () => {
    fileInputRef.current.click();
  };

  return (
    <div className="w-full">
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`w-full relative rounded-3xl p-10 border-2 border-dashed flex flex-col items-center justify-center text-center transition-all duration-300 backdrop-blur-md bg-white/40
          ${dragActive ? 'border-primary bg-primary/5 scale-98 shadow-inner' : 'border-slate-200 hover:border-slate-300'}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.docx"
          onChange={handleChange}
        />

        {uploading ? (
          <div className="space-y-6 w-full max-w-xs">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto text-primary">
              <RefreshCw size={28} className="animate-spin" />
            </div>
            <div className="space-y-2">
              <h4 className="font-display font-bold text-slate-800">Parsing Resume Intelligence...</h4>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Progress: {progress}%</p>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-premium transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : success ? (
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto text-emerald-500">
              <CheckCircle size={28} className="animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="font-display font-bold text-slate-800">Profile Extracted Successfully!</h4>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Opening Resume Dashboard...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto text-primary shadow-glow-primary/5">
              <Upload size={28} />
            </div>
            <div className="space-y-2">
              <h4 className="font-display font-bold text-slate-800 text-lg">Upload your Resume</h4>
              <p className="text-slate-400 text-sm font-medium">Drag and drop your file here, or click to browse</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Supports PDF & DOCX (Max 5MB)</p>
            </div>
            <button
              onClick={triggerInput}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-850 text-white rounded-2xl text-xs font-bold transition-all shadow-md active:scale-95"
            >
              Browse File
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-bold max-w-sm">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
