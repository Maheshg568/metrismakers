'use client';

import React, { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { z } from 'zod';
import { Badge } from '@/components/ui/Badge';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { formatDate } from '@/lib/utils';
import { reviewRepository } from '@/services';
import type { Product, Review } from '@/types/domain';

const reviewSchema = z.object({
  authorName: z.string().trim().min(2, 'Please enter your name (at least 2 characters).'),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, 'Please enter a short review title.'),
  comment: z.string().trim().min(10, 'Please share at least 10 characters about your mattress.'),
  orderNumber: z.string().trim().optional(),
  authorEmail: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .optional()
    .or(z.literal('')),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

interface ProductReviewsProps {
  product: Product;
  approvedReviews: Review[];
}

export function ProductReviews({ product, approvedReviews }: ProductReviewsProps) {
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      authorName: '',
      rating: 5,
      title: '',
      comment: '',
      orderNumber: '',
      authorEmail: '',
    },
  });

  const selectedRating = watch('rating');

  const stats = useMemo(() => {
    const count = approvedReviews.length;
    if (count === 0) {
      return {
        count: 0,
        average: 0,
        distribution: [5, 4, 3, 2, 1].map((star) => ({ star, count: 0, pct: 0 })),
      };
    }

    const total = approvedReviews.reduce((sum, r) => sum + r.rating, 0);
    const distribution = [5, 4, 3, 2, 1].map((star) => {
      const c = approvedReviews.filter((r) => r.rating === star).length;
      return { star, count: c, pct: Math.round((c / count) * 100) };
    });

    return {
      count,
      average: total / count,
      distribution,
    };
  }, [approvedReviews]);

  const onSubmit = async (values: ReviewFormValues) => {
    setSubmitError(null);
    setSubmittedNotice(false);
    try {
      await reviewRepository.submit({
        productId: product.id,
        productName: product.name,
        authorName: values.authorName,
        rating: values.rating as 1 | 2 | 3 | 4 | 5,
        title: values.title,
        comment: values.comment,
        orderNumber: values.orderNumber || undefined,
        authorEmail: values.authorEmail || undefined,
      });
      reset({ authorName: '', rating: 5, title: '', comment: '', orderNumber: '', authorEmail: '' });
      setSubmittedNotice(true);
    } catch {
      setSubmitError('Could not save your review. Please try again.');
    }
  };

  return (
    <section id="reviews" className="mt-16 border-t border-black/8 pt-14">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <Eyebrow>Verified & Moderated Feedback</Eyebrow>
            <h2 className="text-3xl font-bold tracking-tight text-[#0E0E11]">
              Customer Reviews
            </h2>
          </div>

          {stats.count === 0 ? (
            <div className="rounded-3xl border border-black/8 bg-[#F4F5F8] p-10 text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-[#5A5F6A]" aria-hidden="true" />
              <p className="mt-3 text-lg font-bold text-[#0E0E11]">
                No approved reviews yet
              </p>
              <p className="mt-1 text-sm text-[#5A5F6A]">
                Be the first to share your experience with the {product.name}.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-6 rounded-3xl border border-black/8 bg-[#F4F5F8] p-6 sm:grid-cols-2">
                <div className="flex flex-col justify-center">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-[#0E0E11] tabular-nums">
                      {stats.average.toFixed(1)}
                    </span>
                    <span className="text-sm text-[#5A5F6A]">out of 5</span>
                  </div>
                  <div
                    className="mt-2 flex items-center gap-1"
                    aria-label={`Average rating ${stats.average.toFixed(1)} out of 5`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-4 w-4 ${
                          star <= Math.round(stats.average)
                            ? 'fill-[#1463FF] text-[#1463FF]'
                            : 'text-black/15'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-[#5A5F6A]">
                    Based on {stats.count} approved {stats.count === 1 ? 'review' : 'reviews'}
                  </p>
                </div>

                <div className="space-y-2">
                  {stats.distribution.map((row) => (
                    <div key={row.star} className="flex items-center gap-2 text-xs">
                      <span className="w-8 font-semibold text-[#0E0E11]">{row.star}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10">
                        <div
                          className="h-full rounded-full bg-[#1463FF]"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[#5A5F6A]">{row.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {approvedReviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-3xl border border-black/8 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= review.rating
                                  ? 'fill-[#1463FF] text-[#1463FF]'
                                  : 'text-black/15'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm font-bold text-[#0E0E11]">{review.title}</span>
                      </div>

                      {review.isVerifiedPurchase && (
                        <Badge variant="green">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Verified Purchase
                        </Badge>
                      )}
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[#424650]">
                      {review.comment}
                    </p>

                    <p className="mt-3 text-xs text-[#5A5F6A]">
                      <span className="font-semibold text-[#0E0E11]">{review.authorName}</span>
                      <span> • {formatDate(review.createdAt)}</span>
                    </p>

                    {review.adminResponse && (
                      <div className="mt-4 rounded-2xl border border-black/8 bg-[#F4F5F8] p-3.5 text-xs text-[#424650]">
                        <p className="font-bold text-[#1463FF]">Workshop Response:</p>
                        <p className="mt-0.5">{review.adminResponse}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Submission Form */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-black/8 bg-[#F4F5F8] p-6">
            <h3 className="text-xl font-bold text-[#0E0E11]">
              Write a Guest Review
            </h3>
            <p className="mt-1 text-xs text-[#5A5F6A]">
              No account needed. New reviews are held in pending status until approved in Admin.
            </p>

            {submittedNotice && (
              <div
                role="status"
                className="mt-4 rounded-2xl border border-[#10B981]/30 bg-[#10B981]/10 p-3.5 text-xs text-[#065F46]"
              >
                <p className="font-bold">Review submitted for moderation</p>
                <p className="mt-0.5">
                  Thank you! An administrator can approve your review in{' '}
                  <span className="font-semibold">/admin/reviews</span> to publish it here.
                </p>
              </div>
            )}

            {submitError && (
              <div role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
              <div>
                <span className="block text-xs font-semibold text-[#0E0E11]">Rating</span>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setValue('rating', star, { shouldValidate: true })}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="rounded-lg p-1 transition-colors hover:bg-white"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= selectedRating
                            ? 'fill-[#1463FF] text-[#1463FF]'
                            : 'text-black/20'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="rev-name" className="block text-xs font-semibold text-[#0E0E11]">
                  Your Name *
                </label>
                <input
                  id="rev-name"
                  type="text"
                  {...register('authorName')}
                  className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3 py-2.5 text-sm"
                  placeholder="e.g. Priya Menon"
                />
                {errors.authorName && (
                  <p className="mt-1 text-xs text-red-700">{errors.authorName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="rev-title" className="block text-xs font-semibold text-[#0E0E11]">
                  Review Title *
                </label>
                <input
                  id="rev-title"
                  type="text"
                  {...register('title')}
                  className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3 py-2.5 text-sm"
                  placeholder="Summarize your comfort experience"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-red-700">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="rev-comment" className="block text-xs font-semibold text-[#0E0E11]">
                  Review *
                </label>
                <textarea
                  id="rev-comment"
                  rows={3}
                  {...register('comment')}
                  className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3 py-2.5 text-sm"
                  placeholder="Share how the firmness, support, and finish feel..."
                />
                {errors.comment && (
                  <p className="mt-1 text-xs text-red-700">{errors.comment.message}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-order" className="block text-xs font-semibold text-[#0E0E11]">
                    Order Number (Optional)
                  </label>
                  <input
                    id="rev-order"
                    type="text"
                    {...register('orderNumber')}
                    className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3 py-2 text-sm"
                    placeholder="MMS-2026-1001"
                  />
                  <p className="mt-1 text-[11px] text-[#5A5F6A]">
                    Adds Verified Purchase badge if matched.
                  </p>
                </div>

                <div>
                  <label htmlFor="rev-email" className="block text-xs font-semibold text-[#0E0E11]">
                    Email (Optional, Private)
                  </label>
                  <input
                    id="rev-email"
                    type="email"
                    {...register('authorEmail')}
                    className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3 py-2 text-sm"
                    placeholder="Not shown publicly"
                  />
                  {errors.authorEmail && (
                    <p className="mt-1 text-xs text-red-700">{errors.authorEmail.message}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-[#0E0E11] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1463FF] disabled:opacity-60"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
