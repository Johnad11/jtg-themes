import React from "react";
import { X, Download, HardDrive, Layers, LogOut, FileArchive, CheckCircle2, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function UserLibraryDrawer({ isOpen, onClose }) {
  const { currentUser, userLibrary, logout } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#0a0e29] border-l border-[rgba(22,44,153,0.35)] shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="p-6 border-b border-[rgba(22,44,153,0.3)] bg-[#111633]/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={currentUser?.photoURL || currentUser?.avatar || "/logo.png"}
                alt="Avatar"
                className="w-10 h-10 rounded-full border border-[#1BA657] p-0.5 bg-[#0a0e29] object-cover"
              />
              <div>
                <h2 className="text-sm font-extrabold text-white">{currentUser?.name || "Trader Account"}</h2>
                <p className="text-[11px] text-slate-400 font-mono">{currentUser?.email}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-full text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#1BA657]" /> My Purchased Themes ({userLibrary.length})
              </span>
            </div>

            {userLibrary.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#111633] flex items-center justify-center border border-slate-800">
                  <FileArchive className="w-6 h-6 text-slate-500" />
                </div>
                <p className="text-slate-300 text-xs font-medium">No themes purchased yet.</p>
                <p className="text-slate-500 text-[11px] max-w-xs">
                  Purchases made with your email are automatically unlocked and stored here for lifetime re-downloading.
                </p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl glass-button-primary font-bold text-xs mt-2"
                >
                  Explore Theme Catalog
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {userLibrary.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#111633]/70 border border-[rgba(22,44,153,0.3)] space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={item.product?.previews?.[0]?.url}
                        alt={item.product?.title}
                        className="w-16 h-16 object-cover rounded-xl border border-slate-700/50"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#1BA657]/20 text-[#1BA657]">
                          Active License
                        </span>
                        <h4 className="text-xs font-bold text-white truncate mt-1">
                          {item.product?.title}
                        </h4>
                        <p className="text-[11px] text-slate-400 font-mono">
                          Ref: {item.reference}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-mono">
                        {item.product?.downloadSize}
                      </span>
                      <a
                        href={item.product?.downloadUrl || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg glass-button-primary text-xs font-bold flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download ZIP
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-[rgba(22,44,153,0.3)] bg-[#111633]/80 flex items-center justify-between">
            <button
              onClick={() => {
                logout();
                onClose();
              }}
              className="flex items-center gap-2 text-xs font-semibold text-rose-400 hover:text-rose-300 transition"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
            <span className="text-[11px] text-slate-500 font-mono">
              JTG Cloud License v2.4
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}
