"use client"

import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { format } from "date-fns"
import Link from "next/link"
import { Search, X, Filter, FileSearch } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { StepBadge } from "@/components/refund-case/ReturnSteps"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/shared/PageHeader"
import { DateRangePicker } from "@/components/shared/DateRangePicker"
import { EmptyState } from "@/components/shared/EmptyState"
import { useDebounce } from "@/hooks/useDebounce"
import {
  useRefundRequests,
} from "@/hooks/useRefundRequests"
import { formatINR, formatRelativeTime, cn } from "@/lib/utils"
import type { RefundRequestFilters, RefundRequestStatus } from "@/types/refund-request.types"

const STATUS_TABS: Array<{ value: RefundRequestStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Open" },
  { value: "APPROVED", label: "Refunded" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
]

const DEFAULT_LIMIT = 20
const VALID_LIMITS = [20, 50, 100]

export default function RefundRequestsPage() {
  return (
    <Suspense fallback={<RefundRequestsLoadingSkeleton />}>
      <RefundRequestsContent />
    </Suspense>
  )
}

function RefundRequestsContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "")
  const [statusFilter, setStatusFilter] = useState<RefundRequestStatus | "">(() => {
    const v = searchParams.get("status")
    return v === "PENDING" || v === "APPROVED" || v === "REJECTED" || v === "CANCELLED" ? v : ""
  })
  const [page, setPageState] = useState(() => {
    const fromUrl = Number(searchParams.get("page"))
    return Number.isFinite(fromUrl) && fromUrl > 0 ? fromUrl : 1
  })
  const [limit, setLimit] = useState(() => {
    const fromUrl = Number(searchParams.get("limit"))
    return VALID_LIMITS.includes(fromUrl) ? fromUrl : DEFAULT_LIMIT
  })
  const [showFilters, setShowFilters] = useState(false)
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>(() => {
    const start = searchParams.get("startDate")
    const end = searchParams.get("endDate")
    return {
      from: start ? new Date(start) : undefined,
      to: end ? new Date(end) : undefined,
    }
  })


  const updateQuery = useCallback(
    (updates: Record<string, string | number | undefined>) => {
      const params = new URLSearchParams(searchParams.toString())
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === "") params.delete(key)
        else params.set(key, String(value))
      }
      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  const setPage = useCallback(
    (next: number | ((prev: number) => number)) => {
      setPageState((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next
        updateQuery({ page: resolved > 1 ? resolved : undefined })
        return resolved
      })
    },
    [updateQuery],
  )

  const handleStatusTab = useCallback(
    (value: string) => {
      const next = value === "ALL" ? "" : (value as RefundRequestStatus)
      setStatusFilter(next)
      setPageState(1)
      updateQuery({ status: next, page: undefined })
    },
    [updateQuery],
  )

  const handleDateRangeChange = useCallback(
    (r: { from?: Date; to?: Date }) => {
      setDateRange(r)
      setPageState(1)
      updateQuery({
        startDate: r.from ? format(r.from, "yyyy-MM-dd") : undefined,
        endDate: r.to ? format(r.to, "yyyy-MM-dd") : undefined,
        page: undefined,
      })
    },
    [updateQuery],
  )

  const handleLimitChange = useCallback(
    (v: string) => {
      const next = Number(v)
      setLimit(next)
      setPageState(1)
      updateQuery({ limit: next === DEFAULT_LIMIT ? undefined : next, page: undefined })
    },
    [updateQuery],
  )

  const debouncedSearch = useDebounce(search, 400)
  const isFirstSearchSync = useRef(true)
  useEffect(() => {
    if (isFirstSearchSync.current) {
      isFirstSearchSync.current = false
      return
    }
    setPageState(1)
    updateQuery({ search: debouncedSearch, page: undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const filters: RefundRequestFilters = {
    page,
    limit,
    ...(statusFilter && { status: statusFilter }),
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(dateRange.from && { startDate: format(dateRange.from, "yyyy-MM-dd") }),
    ...(dateRange.to && { endDate: format(dateRange.to, "yyyy-MM-dd") }),
  }

  const { data, isLoading } = useRefundRequests(filters)

  const requests = data?.requests ?? []
  const pagination = data?.pagination

  const hasActiveFilters = Boolean(search || statusFilter || dateRange.from)

  const clearFilters = () => {
    setSearch("")
    setStatusFilter("")
    setDateRange({})
    setPageState(1)
    updateQuery({ search: undefined, status: undefined, startDate: undefined, endDate: undefined, page: undefined })
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Returns and refunds" subtitle="Money is sent only after the item is back" />

      <Tabs value={statusFilter || "ALL"} onValueChange={handleStatusTab} className="w-full">
        <TabsList className="h-9 w-full justify-start overflow-x-auto flex-nowrap">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="text-xs px-3">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="Search refund requests"
            placeholder="Search order number, customer name, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className={cn(showFilters && "bg-accent")}
        >
          <Filter className="h-4 w-4 mr-1.5" />
          Filters
        </Button>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-muted/50 border animate-fade-in">
          <DateRangePicker value={dateRange} onChange={handleDateRangeChange} className="w-[220px]" />
        </div>
      )}

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[140px]">Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Requested</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-60">
                  <EmptyState
                    title="No refund requests found"
                    description={
                      hasActiveFilters
                        ? "Try adjusting your filters"
                        : "Customer refund requests will appear here"
                    }
                    actionLabel={hasActiveFilters ? "Clear Filters" : undefined}
                    onAction={hasActiveFilters ? clearFilters : undefined}
                  />
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => {
                return (
                  <TableRow key={request.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium text-sm">
                      <Link href={`/refund-requests/${request.id}`} className="hover:underline">#{request.order_number}</Link>
                      {request.order_created_at && <p className="mt-0.5 text-xs font-normal text-muted-foreground">Purchased {format(new Date(request.order_created_at), "dd MMM yyyy")}</p>}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium text-foreground truncate max-w-[180px]">
                          {request.customer_name || "—"}
                        </p>
                        <p className="text-xs text-muted-foreground">{request.customer_phone || "—"}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {request.item_scope === "ALL" ? (
                        <span className="text-sm text-foreground">All items</span>
                      ) : (
                        <span className="text-sm text-foreground">
                          {request.items?.length ?? 0} item{(request.items?.length ?? 0) === 1 ? "" : "s"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground truncate block max-w-[240px]" title={request.description}>
                        {request.description}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StepBadge step={request.step ?? (request.status === "APPROVED" ? "REFUNDED" : request.status === "PENDING" ? "TALK" : request.status)} />
                      {request.status !== "PENDING" && request.refund_amount != null && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {request.status === "APPROVED"
                            ? `${formatINR(request.refund_amount)} via ${request.refund_to === "original" ? "original payment" : request.refund_to === "upi" ? "UPI" : "wallet"}`
                            : null}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {formatRelativeTime(request.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="outline" className="h-7 text-xs" asChild>
                          <Link href={`/refund-requests/${request.id}`}>
                            <FileSearch className="h-3.5 w-3.5 mr-1" />
                            Open and talk
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>

        {pagination && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20">
            <div className="flex items-center gap-3">
              <p className="text-xs text-muted-foreground">
                Showing {(pagination.page - 1) * pagination.limit + 1}–
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
                {pagination.total} requests
              </p>
              <Select value={String(limit)} onValueChange={handleLimitChange}>
                <SelectTrigger className="h-7 w-[110px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="20">20 / page</SelectItem>
                  <SelectItem value="50">50 / page</SelectItem>
                  <SelectItem value="100">100 / page</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="h-8 text-xs"
                >
                  Previous
                </Button>
                {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                  let pageNum: number
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1
                  } else if (page <= 3) {
                    pageNum = i + 1
                  } else if (page >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i
                  } else {
                    pageNum = page - 2 + i
                  }
                  return (
                    <Button
                      key={pageNum}
                      variant={pageNum === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setPage(pageNum)}
                      className="h-8 w-8 text-xs p-0"
                    >
                      {pageNum}
                    </Button>
                  )
                })}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 text-xs"
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function RefundRequestsLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  )
}
