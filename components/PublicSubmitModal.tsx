"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function PublicSubmitModal({ isOpen, onClose }: Props) {
  const [form, setForm] = useState({ name: "", url: "", category: "World News", notes: "" });
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/submit-rss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        toast.success(data.message || "Submission received. Thank you!");
        setForm({ name: "", url: "", category: "World News", notes: "" });
        onClose();
      } else {
        toast.error(data.error || "Submission failed");
      }
    } catch (err) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md border border-gray-200 dark:border-gray-700">
        <div className="flex justify-between items-center p-6 border-b dark:border-gray-700">
          <h2 className="text-xl font-semibold">Submit a News Source</h2>
          <button onClick={onClose}><X /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-sm font-medium">Feed Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full mt-1 p-2 border rounded-lg dark:bg-gray-800"
              placeholder="BBC World News"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium">RSS URL</label>
            <input
              type="url"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="w-full mt-1 p-2 border rounded-lg dark:bg-gray-800"
              placeholder="https://feeds.bbci.co.uk/news/world/rss.xml"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium">Category</label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full mt-1 p-2 border rounded-lg dark:bg-gray-800"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Notes (optional)</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full mt-1 p-2 border rounded-lg dark:bg-gray-800"
              rows={2}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-black dark:bg-white text-white dark:text-black rounded-xl font-medium disabled:opacity-60"
          >
            {loading ? "Submitting..." : "Submit for Review"}
          </button>

          <p className="text-xs text-center text-[var(--color-muted)]">
            Thank you. Submissions are reviewed and added if they meet our standards (English-language, reputable news sources).
          </p>
        </form>
      </div>
    </div>
  );
}
