"use client";

import React, { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function SubmitRssModal({ isOpen, onClose, onSuccess }: Props) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("World News");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !name) return;

    setLoading(true);

    try {
      const res = await fetch("/api/sources/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), name: name.trim(), category }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        toast.success("RSS feed submitted successfully! It has been added to the system.");
        onSuccess();
        onClose();
        setUrl("");
        setName("");
      } else {
        toast.error(data.error || "Failed to submit feed");
      }
    } catch (err) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-[300] flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-[#1f2937] rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-[#1f2937]">
          <h2 className="text-xl font-semibold">Submit Custom RSS Feed</h2>
          <button onClick={onClose} className="text-[#6b7280] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm text-[#9ca3af] mb-1.5">RSS Feed URL *</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/rss"
              className="w-full bg-[#0a0f1c] border border-[#1f2937] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#3b82f6]"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-[#9ca3af] mb-1.5">Feed Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. My Local News"
              className="w-full bg-[#0a0f1c] border border-[#1f2937] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#3b82f6]"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-[#9ca3af] mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#0a0f1c] border border-[#1f2937] rounded-xl px-4 py-3 text-sm"
            >
              <option>World News</option>
              <option>Technology</option>
              <option>Business & Finance</option>
              <option>Science</option>
              <option>Politics</option>
              <option>Entertainment</option>
            </select>
          </div>

          <div className="text-xs text-[#6b7280] pt-2">
            Only English-language news-related feeds are accepted. All submissions are reviewed.
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-[#1f2937] rounded-xl text-sm"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !url || !name}
              className="flex-1 py-3 bg-[#3b82f6] text-white rounded-xl text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Feed"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
