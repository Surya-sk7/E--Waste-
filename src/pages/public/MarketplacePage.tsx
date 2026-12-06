import React, { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, RotateCcw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ListingCard } from '../../components/cards/ListingCard';
import { EmptyState } from '../../components/common/EmptyState';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Pagination } from '../../components/common/Pagination';
import { SearchBar } from '../../components/common/SearchBar';
import { MOCK_LISTINGS } from '../../data/mockData';
import { useDebounce } from '../../hooks/useDebounce';
import { cn } from '../../utils/cn';

const CATEGORY_OPTIONS = [
  { label: 'All Categories', value: 'ALL' },
  { label: 'Smartphones', value: 'Smartphones' },
  { label: 'Laptops', value: 'Laptops' },
  { label: 'Desktop computers', value: 'Desktop computers' },
  { label: 'Tablets', value: 'Tablets' },
  { label: 'Televisions', value: 'Televisions' },
  { label: 'Printers', value: 'Printers' },
  { label: 'Home appliances', value: 'Home appliances' },
  { label: 'Accessories', value: 'Accessories' },
  { label: 'Cables and components', value: 'Cables and components' },
];

const CONDITION_OPTIONS = [
  { label: 'All Conditions', value: 'ALL' },
  { label: 'Working', value: 'Working' },
  { label: 'Refurbishable', value: 'Refurbishable' },
  { label: 'Parts Only', value: 'Parts Only' },
  { label: 'Scrap / Raw Material', value: 'Scrap / Raw Material' },
];

const SORT_OPTIONS = [
  { label: 'Sort: Featured', value: 'featured' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Newest First', value: 'newest' },
  { label: 'Highest CO₂e Saved', value: 'co2_desc' },
];

const PAGE_SIZE = 6;

export const MarketplacePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? 'ALL');
  const [brand, setBrand] = useState('ALL');
  const [condition, setCondition] = useState('ALL');
  const [location, setLocation] = useState('ALL');
  const [sortBy, setSortBy] = useState('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const q = searchParams.get('q');
    const cat = searchParams.get('category');
    if (q !== null) setSearch(q);
    if (cat !== null) setCategory(cat);
  }, [searchParams]);

  const debouncedSearch = useDebounce(search, 200);

  const brandOptions = useMemo(() => {
    const unique = Array.from(new Set(MOCK_LISTINGS.map((l) => l.brand))).sort();
    return [{ label: 'All Brands', value: 'ALL' }, ...unique.map((b) => ({ label: b, value: b }))];
  }, []);

  const locationOptions = useMemo(() => {
    const unique = Array.from(new Set(MOCK_LISTINGS.map((l) => l.location))).sort();
    return [
      { label: 'All Locations', value: 'ALL' },
      ...unique.map((loc) => ({ label: loc, value: loc })),
    ];
  }, []);

  const filteredAndSorted = useMemo(() => {
    const filtered = MOCK_LISTINGS.filter((item) => {
      const q = debouncedSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      const matchesCategory = category === 'ALL' || item.category === category;
      const matchesBrand = brand === 'ALL' || item.brand === brand;
      const matchesCondition = condition === 'ALL' || item.condition === condition;
      const matchesLocation = location === 'ALL' || item.location === location;
      return matchesSearch && matchesCategory && matchesBrand && matchesCondition && matchesLocation;
    });

    const sorted = [...filtered];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.estimatedValueUsd - b.estimatedValueUsd);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.estimatedValueUsd - a.estimatedValueUsd);
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else if (sortBy === 'co2_desc') {
      sorted.sort((a, b) => b.co2SavedKg - a.co2SavedKg);
    }
    return sorted;
  }, [debouncedSearch, category, brand, condition, location, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredAndSorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleReset = () => {
    setSearch('');
    setCategory('ALL');
    setBrand('ALL');
    setCondition('ALL');
    setLocation('ALL');
    setSortBy('featured');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
            Circular Exchange
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#1E293B]">E-Waste Marketplace</h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Explore reusable electronics, refurbishable corporate lots, and recoverable hardware
            components.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
              viewMode === 'grid'
                ? 'border-[#14532D] bg-[#14532D] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <LayoutGrid className="h-4 w-4" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="List view"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
              viewMode === 'list'
                ? 'border-[#14532D] bg-[#14532D] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <List className="h-4 w-4" />
            List
          </button>
        </div>
      </div>

      {/* Filters & Sorting Bar */}
      <div className="eco-card mb-6 space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by device name, brand, category, or city..."
            className="flex-1"
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              label="Sort"
              value={sortBy}
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              options={SORT_OPTIONS}
            />
            <button
              type="button"
              onClick={handleReset}
              className="eco-btn-outline py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <FilterDropdown
            label="Category"
            value={category}
            onChange={(val) => {
              setCategory(val);
              setPage(1);
            }}
            options={CATEGORY_OPTIONS}
            className="w-full [&>select]:w-full"
          />
          <FilterDropdown
            label="Brand"
            value={brand}
            onChange={(val) => {
              setBrand(val);
              setPage(1);
            }}
            options={brandOptions}
            className="w-full [&>select]:w-full"
          />
          <FilterDropdown
            label="Condition"
            value={condition}
            onChange={(val) => {
              setCondition(val);
              setPage(1);
            }}
            options={CONDITION_OPTIONS}
            className="w-full [&>select]:w-full"
          />
          <FilterDropdown
            label="Location"
            value={location}
            onChange={(val) => {
              setLocation(val);
              setPage(1);
            }}
            options={locationOptions}
            className="w-full [&>select]:w-full"
          />
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between text-xs text-[#64748B]">
        <span>
          Showing <strong className="text-[#1E293B]">{paginated.length}</strong> of{' '}
          <strong className="text-[#1E293B]">{filteredAndSorted.length}</strong> sample listings
        </span>
      </div>

      {paginated.length === 0 ? (
        <EmptyState
          title="No matching electronics found"
          description="Try clearing one of your category, brand, condition, or location filters."
          action={
            <button type="button" onClick={handleReset} className="eco-btn-outline">
              Reset All Filters
            </button>
          }
        />
      ) : (
        <>
          <div
            className={cn(
              viewMode === 'grid'
                ? 'grid gap-6 md:grid-cols-2 lg:grid-cols-3'
                : 'flex flex-col gap-4'
            )}
          >
            {paginated.map((listing) => (
              <ListingCard key={listing.id} listing={listing} viewMode={viewMode} />
            ))}
          </div>

          <div className="mt-8">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={filteredAndSorted.length}
            />
          </div>
        </>
      )}
    </div>
  );
};
