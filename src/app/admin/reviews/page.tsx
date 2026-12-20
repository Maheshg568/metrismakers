'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Star, XCircle } from 'lucide-react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { formatDateTime } from '@/lib/utils';
import { reviewRepository } from '@/services';
import type { Review, ReviewStatus } from '@/types/domain';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ReviewStatus | 'all'>('all');
  const [responses, setResponses] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const list = await reviewRepository.listAll();
      setReviews(list);
      const map: Record<string, string> = {};
      list.forEach((r) => {
        map[r.id] = r.adminResponse ?? '';
      });
      setResponses(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const list = await reviewRepository.listAll();
        if (!mounted) return;
        setReviews(list);
        const map: Record<string, string> = {};
        list.forEach((r) => {
          map[r.id] = r.adminResponse ?? '';
        });
        setResponses(map);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(
    () => (filter === 'all' ? reviews : reviews.filter((r) => r.status === filter)),
    [reviews, filter]
  );

  const moderate = async (reviewId: string, status: ReviewStatus) => {
    await reviewRepository.moderate({
      reviewId,
      status,
      adminResponse: responses[reviewId],
    });
    await load();
  };

  return (
    <AdminLayout
      title="Review Moderation"
      subtitle="Approve or reject guest reviews and add optional workshop responses."
    >
      <div className="flex flex-wrap gap-2">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition-colors ${
              filter === tab
                ? 'bg-[#0E0E11] text-white'
                : 'border border-black/12 bg-white text-[#0E0E11] hover:bg-[#F4F5F8]'
            }`}
          >
            {tab} ({tab === 'all' ? reviews.length : reviews.filter((r) => r.status === tab).length})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl bg-[#EFEAE0]" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-10 text-center text-sm text-[#57635E]">
          No reviews in this status.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        rev.status === 'approved'
                          ? 'bg-[#E6EDE4] text-[#173F35]'
                          : rev.status === 'rejected'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-[#F7EBE5] text-[#9C4E2E]'
                      }`}
                    >
                      {rev.status}
                    </span>
                    {rev.isVerifiedPurchase && (
                      <span className="rounded-md bg-[#E6EDE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#173F35]">
                        Verified Purchase ({rev.orderNumber})
                      </span>
                    )}
                    <span className="text-xs font-semibold text-[#57635E]">
                      {rev.productName}
                    </span>
                  </div>

                  <h2 className="mt-2 font-serif text-lg font-semibold text-[#17221E]">{rev.title}</h2>
                </div>

                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= rev.rating
                          ? 'fill-[#C97855] text-[#C97855]'
                          : 'text-[#D8D0C1]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="text-sm text-[#46524E]">{rev.comment}</p>
              <p className="text-xs text-[#57635E]">
                By <span className="font-semibold text-[#17221E]">{rev.authorName}</span>
                {rev.authorEmail ? ` (${rev.authorEmail})` : ''} • {formatDateTime(rev.createdAt)}
              </p>

              <div className="border-t border-[#EFEAE0] pt-3 space-y-2">
                <label className="block text-xs font-semibold text-[#17221E]">
                  Optional Workshop Response
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={responses[rev.id] ?? ''}
                    onChange={(e) =>
                      setResponses((prev) => ({ ...prev, [rev.id]: e.target.value }))
                    }
                    placeholder="Thank you for your feedback..."
                    className="flex-1 rounded-xl border border-[#D8D0C1] bg-[#F7F4EE]/50 px-3 py-2 text-xs focus:bg-[#FFFDF9]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void moderate(rev.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-full bg-[#1463FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E52DB]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void moderate(rev.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
