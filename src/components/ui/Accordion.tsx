'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AccordionItem {
  id: string;
  title: string;
  subtitle?: string;
  content: React.ReactNode;
  defaultOpen?: boolean;
}

export function Accordion({ items }: { items: AccordionItem[] }) {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    items.forEach((item) => {
      if (item.defaultOpen) initial[item.id] = true;
    });
    return initial;
  });

  const toggle = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="divide-y divide-black/8 rounded-3xl border border-black/8 bg-white">
      {items.map((item) => {
        const isOpen = Boolean(openIds[item.id]);
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#F4F5F8]/60"
            >
              <div>
                <span className="block text-sm font-semibold text-[#0E0E11]">{item.title}</span>
                {item.subtitle && (
                  <span className="mt-0.5 block text-xs text-[#5A5F6A]">{item.subtitle}</span>
                )}
              </div>
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 transition-all duration-200',
                  isOpen && 'rotate-180 border-[#1463FF] bg-[#1463FF] text-white'
                )}
                aria-hidden="true"
              >
                <ChevronDown className="h-4 w-4" />
              </span>
            </button>
            {isOpen && (
              <div className="border-t border-black/6 px-6 py-4 text-sm leading-relaxed text-[#424650]">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
