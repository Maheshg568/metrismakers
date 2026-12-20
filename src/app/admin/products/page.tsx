'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  ImagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { ProductImage } from '@/components/ui/ProductImage';
import {
  ALL_FIRMNESS_IDS,
  ALL_MATERIAL_IDS,
  ALL_SIZE_IDS,
  ALL_STUFFING_IDS,
  ALL_THICKNESS_VALUES,
  FIRMNESS_OPTIONS,
  MATERIAL_OPTIONS,
  SIZE_OPTIONS,
  STUFFING_OPTIONS,
  THICKNESS_OPTIONS,
} from '@/features/pricing/options';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency, majorToMinor, minorToMajor } from '@/lib/currency';
import { generateId, slugify } from '@/lib/utils';
import { mediaService, productRepository } from '@/services';
import type {
  FirmnessId,
  MaterialId,
  Product,
  ProductImage as ProductImageType,
  SizeId,
  StuffingId,
  ThicknessInches,
} from '@/types/domain';

const LIBRARY_PRODUCT_IMAGES = Array.from({ length: 18 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return `/images/products/mattress-${num}.jpeg`;
});

function createBlankProduct(): Product {
  const now = new Date().toISOString();
  return {
    id: generateId('prod'),
    slug: '',
    skuPrefix: 'MMS-NEW',
    name: '',
    subtitle: '',
    description: '',
    category: 'Memory Foam',
    basePriceMinor: 999900,
    stock: 10,
    isActive: true,
    isFeatured: false,
    allowCustomSize: true,
    supportedSizes: ['single', 'double', 'queen', 'king', 'custom'],
    supportedMaterials: ['memory-foam', 'hybrid'],
    supportedStuffings: ['memory-foam-comfort', 'high-resilience-foam'],
    supportedFirmnesses: ['medium', 'medium-firm'],
    supportedThicknesses: [6, 8, 10],
    defaultConfiguration: {
      size: 'queen',
      material: 'memory-foam',
      stuffing: 'memory-foam-comfort',
      firmness: 'medium',
      thicknessInches: 8,
    },
    pricingRule: {
      id: generateId('rule'),
      label: 'Standard Pricing Rule',
      sizeAdjustmentsMinor: {},
      materialAdjustmentsMinor: {},
      stuffingAdjustmentsMinor: {},
      firmnessAdjustmentsMinor: {},
      thicknessAdjustmentsMinor: {},
      customSqInchRateMinor: 350,
    },
    unavailableCombinations: [],
    variants: [],
    images: [],
    specifications: [{ label: 'Manufacturing Origin', value: 'Made to order in workshop' }],
    careInstructions: ['Rotate head-to-toe every 90 days.'],
    warrantyYears: 7,
    leadTimeDays: 5,
    seoTitle: '',
    seoDescription: '',
    createdAt: now,
    updatedAt: now,
  };
}

export default function AdminProductsPage() {
  const { settings } = useStoreSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [editing, setEditing] = useState<Product | null>(null);
  const [basePriceMajor, setBasePriceMajor] = useState('9999');
  const [careText, setCareText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const list = await productRepository.list({ includeInactive: true });
      setProducts(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const list = await productRepository.list({ includeInactive: true });
        if (mounted) setProducts(list);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'active' && !p.isActive) return false;
      if (statusFilter === 'inactive' && p.isActive) return false;
      if (q) {
        return `${p.name} ${p.slug} ${p.category}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, search, statusFilter]);

  const openEditor = (product: Product) => {
    setEditing(structuredClone(product));
    setBasePriceMajor(String(minorToMajor(product.basePriceMinor)));
    setCareText(product.careInstructions.join('\n'));
    setFormError(null);
    setImageError(null);
  };

  const handleToggleActive = async (product: Product) => {
    await productRepository.save({ ...product, isActive: !product.isActive });
    await loadProducts();
  };

  const handleDuplicate = async (id: string) => {
    await productRepository.duplicate(id);
    await loadProducts();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this demo product?')) return;
    await productRepository.delete(id);
    await loadProducts();
  };

  const toggleArrayValue = <T,>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((item) => item !== val) : [...arr, val];

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || !editing) return;
    setImageError(null);
    const nextImages: ProductImageType[] = [...editing.images];

    for (let i = 0; i < files.length; i++) {
      try {
        const preview = await mediaService.validateAndPreviewImage(
          files[i],
          nextImages.length,
          editing.name || 'Mattress preview'
        );
        nextImages.push(preview);
      } catch (err) {
        setImageError(err instanceof Error ? err.message : 'Invalid image file.');
      }
    }

    setEditing({ ...editing, images: nextImages });
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    if (!editing) return;
    const target = index + dir;
    if (target < 0 || target >= editing.images.length) return;
    const copy = [...editing.images];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setEditing({
      ...editing,
      images: copy.map((img, idx) => ({ ...img, order: idx })),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);

    if (!editing.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    if (editing.supportedSizes.length === 0 || editing.supportedMaterials.length === 0 || editing.supportedStuffings.length === 0) {
      setFormError('Select at least one size, core material, and comfort stuffing.');
      return;
    }

    const parsedPrice = Number(basePriceMajor);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Base price must be greater than 0.');
      return;
    }

    const safeSlug = editing.slug.trim() ? slugify(editing.slug) : slugify(editing.name);
    const defaultSize: SizeId = editing.supportedSizes.includes(editing.defaultConfiguration.size)
      ? editing.defaultConfiguration.size
      : editing.supportedSizes[0];
    const defaultMat: MaterialId = editing.supportedMaterials.includes(
      editing.defaultConfiguration.material
    )
      ? editing.defaultConfiguration.material
      : editing.supportedMaterials[0];
    const defaultStuffing: StuffingId = editing.supportedStuffings.includes(
      editing.defaultConfiguration.stuffing
    )
      ? editing.defaultConfiguration.stuffing
      : editing.supportedStuffings[0];

    const toSave: Product = {
      ...editing,
      slug: safeSlug,
      basePriceMinor: majorToMinor(parsedPrice),
      careInstructions: careText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      defaultConfiguration: {
        size: defaultSize,
        material: defaultMat,
        stuffing: defaultStuffing,
        firmness:
          editing.supportedFirmnesses.length > 0
            ? editing.supportedFirmnesses[0]
            : undefined,
        thicknessInches:
          editing.supportedThicknesses.length > 0
            ? editing.supportedThicknesses[0]
            : undefined,
      },
    };

    await productRepository.save(toSave);
    setEditing(null);
    setSaveFeedback(`Saved "${toSave.name}" to local demo catalogue.`);
    setTimeout(() => setSaveFeedback(null), 3000);
    await loadProducts();
  };

  return (
    <AdminLayout
      title="Product Management"
      subtitle="Create, edit, duplicate, and configure mattress models and blank image placeholders."
      actions={
        <button
          type="button"
          onClick={() => openEditor(createBlankProduct())}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1463FF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0E52DB]"
        >
          <Plus className="h-4 w-4" />
          <span>New Mattress</span>
        </button>
      }
    >
      {saveFeedback && (
        <div role="status" className="rounded-xl border border-[#CDD9CA] bg-[#E6EDE4] p-3.5 text-xs font-semibold text-[#173F35]">
          {saveFeedback}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57635E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name, slug, or category..."
            className="w-full rounded-xl border border-[#D8D0C1] bg-[#FFFDF9] py-2.5 pl-10 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          className="rounded-xl border border-[#D8D0C1] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-medium"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-[#EFEAE0]" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-10 text-center text-sm text-[#57635E]">
          No products match your search.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5DFD3] bg-[#F7F4EE] text-[#57635E] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Mattress</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Base Price</th>
                  <th className="px-4 py-3.5">Stock</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {filtered.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-[#F7F4EE]/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-[#F4F5F8]">
                          {p.images[0]?.url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.images[0].url}
                              alt={p.images[0].alt || p.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-[#5A5F6A]">
                              None
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-[#0E0E11]">{p.name}</p>
                          <p className="font-mono text-[11px] text-[#5A5F6A]">
                            /{p.slug} • {p.images.length} img{p.images.length === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[#46524E]">{p.category}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#17221E] tabular-nums">
                      {formatMinorCurrency(p.basePriceMinor, settings.currency, settings.locale)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      <span
                        className={`font-semibold ${
                          p.stock <= 5 ? 'text-[#C97855]' : 'text-[#17221E]'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(p)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          p.isActive
                            ? 'bg-[#E6EDE4] text-[#173F35]'
                            : 'bg-[#EFEAE0] text-[#57635E]'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditor(p)}
                          aria-label={`Edit ${p.name}`}
                          className="rounded-lg border border-[#D8D0C1] bg-[#FFFDF9] p-1.5 hover:border-[#173F35]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(p.id)}
                          aria-label={`Duplicate ${p.name}`}
                          className="rounded-lg border border-[#D8D0C1] bg-[#FFFDF9] p-1.5 hover:border-[#173F35]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="rounded-lg border border-red-200 bg-[#FFFDF9] p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((p) => (
              <div key={p.id} className="rounded-2xl border border-black/8 bg-white p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-[#F4F5F8]">
                      {p.images[0]?.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.images[0].url}
                          alt={p.images[0].alt || p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-[#5A5F6A]">
                          None
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0E0E11]">{p.name}</p>
                      <p className="text-xs text-[#5A5F6A]">
                        {p.category} • {p.images.length} img{p.images.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(p)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.isActive ? 'bg-[#DCE6E0] text-[#1B3630]' : 'bg-[#EFECE4] text-[#5C6662]'
                    }`}
                  >
                    {p.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>
                <div className="flex justify-between text-xs text-[#4B5551]">
                  <span>
                    Base: {formatMinorCurrency(p.basePriceMinor, settings.currency, settings.locale)}
                  </span>
                  <span>Stock: {p.stock}</span>
                </div>
                <div className="flex gap-2 border-t border-[#F2EFE8] pt-3">
                  <button
                    type="button"
                    onClick={() => openEditor(p)}
                    className="flex-1 rounded-lg border border-[#E2DDD2] py-1.5 text-xs font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(p.id)}
                    className="rounded-lg border border-[#E2DDD2] px-3 py-1.5 text-xs font-semibold"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Product Editor Modal */}
      <Dialog.Root open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[94vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[#E2DDD2] bg-white p-6 shadow-2xl focus:outline-none">
            <div className="mb-4 flex items-center justify-between border-b border-[#F2EFE8] pb-3">
              <Dialog.Title className="text-lg font-bold text-[#1B2421]">
                {editing?.name ? `Edit: ${editing.name}` : 'Create New Mattress'}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" aria-label="Close editor" className="rounded-lg p-1 hover:bg-[#F2EFE8]">
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            {editing && (
              <form onSubmit={handleSave} className="space-y-5 text-xs">
                {formError && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                    {formError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-semibold">Name *</label>
                    <input
                      type="text"
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold">Slug (auto-generated if blank)</label>
                    <input
                      type="text"
                      value={editing.slug}
                      onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold">Category</label>
                    <input
                      type="text"
                      value={editing.category}
                      onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold">Base Price ({settings.currency})</label>
                      <input
                        type="number"
                        step="1"
                        value={basePriceMajor}
                        onChange={(e) => setBasePriceMajor(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold">Stock</label>
                      <input
                        type="number"
                        value={editing.stock}
                        onChange={(e) =>
                          setEditing({ ...editing, stock: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold">Subtitle</label>
                  <input
                    type="text"
                    value={editing.subtitle}
                    onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold">Description</label>
                  <textarea
                    rows={3}
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                  />
                </div>

                {/* Configuration Options */}
                <div className="space-y-3 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4">
                  <p className="font-bold text-[#1B2421]">Supported Configuration Options</p>

                  <div>
                    <span className="font-semibold text-[#5C6662]">Sizes:</span>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {ALL_SIZE_IDS.map((id) => (
                        <label key={id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD2] bg-white px-2.5 py-1">
                          <input
                            type="checkbox"
                            checked={editing.supportedSizes.includes(id)}
                            onChange={() =>
                              setEditing({
                                ...editing,
                                supportedSizes: toggleArrayValue(editing.supportedSizes, id),
                              })
                            }
                          />
                          <span>{SIZE_OPTIONS[id].label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-[#5C6662]">Core Materials:</span>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {ALL_MATERIAL_IDS.map((id) => (
                        <label key={id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD2] bg-white px-2.5 py-1">
                          <input
                            type="checkbox"
                            checked={editing.supportedMaterials.includes(id)}
                            onChange={() =>
                              setEditing({
                                ...editing,
                                supportedMaterials: toggleArrayValue(editing.supportedMaterials, id),
                              })
                            }
                          />
                          <span>{MATERIAL_OPTIONS[id].label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-[#5C6662]">Comfort Stuffing:</span>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {ALL_STUFFING_IDS.map((id) => (
                        <label key={id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD2] bg-white px-2.5 py-1">
                          <input
                            type="checkbox"
                            checked={editing.supportedStuffings.includes(id)}
                            onChange={() =>
                              setEditing({
                                ...editing,
                                supportedStuffings: toggleArrayValue(editing.supportedStuffings, id),
                              })
                            }
                          />
                          <span>{STUFFING_OPTIONS[id].label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-[#5C6662]">Firmness:</span>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {ALL_FIRMNESS_IDS.map((id: FirmnessId) => (
                          <label key={id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD2] bg-white px-2 py-1">
                            <input
                              type="checkbox"
                              checked={editing.supportedFirmnesses.includes(id)}
                              onChange={() =>
                                setEditing({
                                  ...editing,
                                  supportedFirmnesses: toggleArrayValue(
                                    editing.supportedFirmnesses,
                                    id
                                  ),
                                })
                              }
                            />
                            <span>{FIRMNESS_OPTIONS[id].label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-[#5C6662]">Thickness:</span>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {ALL_THICKNESS_VALUES.map((thk: ThicknessInches) => (
                          <label key={thk} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD2] bg-white px-2 py-1">
                            <input
                              type="checkbox"
                              checked={editing.supportedThicknesses.includes(thk)}
                              onChange={() =>
                                setEditing({
                                  ...editing,
                                  supportedThicknesses: toggleArrayValue(
                                    editing.supportedThicknesses,
                                    thk
                                  ),
                                })
                              }
                            />
                            <span>{THICKNESS_OPTIONS[thk].label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="inline-flex items-center gap-1.5 font-semibold">
                      <input
                        type="checkbox"
                        checked={editing.allowCustomSize}
                        onChange={(e) =>
                          setEditing({ ...editing, allowCustomSize: e.target.checked })
                        }
                      />
                      <span>Allow Custom Size</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-semibold">
                      <input
                        type="checkbox"
                        checked={editing.isFeatured}
                        onChange={(e) =>
                          setEditing({ ...editing, isFeatured: e.target.checked })
                        }
                      />
                      <span>Featured on Home</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-semibold">
                      <input
                        type="checkbox"
                        checked={editing.isActive}
                        onChange={(e) =>
                          setEditing({ ...editing, isActive: e.target.checked })
                        }
                      />
                      <span>Active in Storefront</span>
                    </label>
                  </div>
                </div>

                {/* Image Manager */}
                <div className="space-y-3 rounded-2xl border border-black/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#0E0E11]">Product Images</p>
                      <p className="text-[11px] text-[#5A5F6A]">
                        Upload JPG/PNG/WebP (up to 5 MB) or pick from the uploaded imgbed gallery below.
                      </p>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0E0E11] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1463FF]">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Upload Image</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="sr-only"
                        onChange={(e) => void handleImageUpload(e.target.files)}
                      />
                    </label>
                  </div>

                  {/* Uploaded imgbed quick-picker */}
                  <div className="rounded-xl border border-black/8 bg-[#F4F5F8] p-3">
                    <p className="mb-2 text-[11px] font-semibold text-[#5A5F6A]">
                      Click an uploaded image to attach it to this product:
                    </p>
                    <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
                      {LIBRARY_PRODUCT_IMAGES.map((url, i) => {
                        const alreadyAdded = editing.images.some((img) => img.url === url);
                        return (
                          <button
                            key={url}
                            type="button"
                            onClick={() => {
                              if (alreadyAdded) return;
                              setEditing({
                                ...editing,
                                images: [
                                  ...editing.images,
                                  {
                                    id: generateId('img'),
                                    url,
                                    alt: `${editing.name || 'Mattress'} view ${editing.images.length + 1}`,
                                    order: editing.images.length,
                                  },
                                ],
                              });
                            }}
                            title={alreadyAdded ? 'Already attached' : `Add mattress-${String(i + 1).padStart(2, '0')}.jpeg`}
                            className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-all ${
                              alreadyAdded
                                ? 'border-[#1463FF] opacity-55'
                                : 'border-transparent hover:border-[#1463FF]'
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="" className="h-full w-full object-cover" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {imageError && (
                    <p className="text-xs font-semibold text-red-700">{imageError}</p>
                  )}

                  {editing.images.length === 0 ? (
                    <div className="max-w-xs">
                      <ProductImage images={[]} productName={editing.name || 'New Mattress'} />
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {editing.images.map((img, idx) => (
                        <li
                          key={img.id}
                          className="flex flex-wrap items-center gap-3 rounded-lg border border-[#E2DDD2] bg-[#FAF8F4] p-2.5"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.url}
                            alt={img.alt}
                            className="h-12 w-16 rounded object-cover"
                          />
                          <input
                            type="text"
                            value={img.alt}
                            onChange={(e) => {
                              const copy = [...editing.images];
                              copy[idx] = { ...copy[idx], alt: e.target.value };
                              setEditing({ ...editing, images: copy });
                            }}
                            placeholder="Alt text"
                            className="flex-1 rounded border border-[#E2DDD2] bg-white px-2 py-1 text-xs"
                          />
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveImage(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Move image up"
                              className="rounded border border-[#E2DDD2] bg-white p-1 disabled:opacity-40"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveImage(idx, 1)}
                              disabled={idx === editing.images.length - 1}
                              aria-label="Move image down"
                              className="rounded border border-[#E2DDD2] bg-white p-1 disabled:opacity-40"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  ...editing,
                                  images: editing.images.filter((item) => item.id !== img.id),
                                })
                              }
                              aria-label="Remove image"
                              className="rounded border border-red-200 bg-white p-1 text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <label className="block font-semibold">Care Instructions (one per line)</label>
                  <textarea
                    rows={3}
                    value={careText}
                    onChange={(e) => setCareText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-semibold">SEO Title</label>
                    <input
                      type="text"
                      value={editing.seoTitle ?? ''}
                      onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold">SEO Description</label>
                    <input
                      type="text"
                      value={editing.seoDescription ?? ''}
                      onChange={(e) =>
                        setEditing({ ...editing, seoDescription: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#F2EFE8] pt-4">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-xl border border-[#E2DDD2] px-4 py-2 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1B3630] px-5 py-2 font-semibold text-white hover:bg-[#264941]"
                  >
                    Save Product
                  </button>
                </div>
              </form>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AdminLayout>
  );
}
