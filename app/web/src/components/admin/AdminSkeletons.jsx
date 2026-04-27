'use client'

import React from 'react'

function SkeletonBlock({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/80 ${className}`} />
}

function SidebarLine({ short = false }) {
  return (
    <div className="flex items-center gap-2 rounded-lg px-2 py-2">
      <SkeletonBlock className="h-4 w-4 rounded-md" />
      <SkeletonBlock className={`h-3.5 ${short ? 'w-16' : 'w-24'}`} />
    </div>
  )
}

export function AdminShellSkeleton() {
  return (
    <div className="min-h-screen flex bg-[#F4F5F7] font-sans">
      <aside className="w-[200px] flex-shrink-0 bg-[#0D1B2A] text-white flex flex-col">
        <div className="flex items-center justify-between px-4 py-[14px] border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-7 w-7 rounded-md bg-white/20" />
            <div className="space-y-1">
              <SkeletonBlock className="h-3 w-20 bg-white/20" />
              <SkeletonBlock className="h-2.5 w-24 bg-white/10" />
            </div>
          </div>
          <SkeletonBlock className="h-5 w-5 rounded-md bg-white/15" />
        </div>

        <div className="flex-1 px-2 py-3">
          <div className="px-2 py-1.5">
            <SkeletonBlock className="h-2.5 w-10 bg-white/10" />
          </div>
          <div className="space-y-1.5">
            <SidebarLine />
            <SidebarLine />
            <SidebarLine short />
            <SidebarLine />
          </div>

          <div className="px-2 py-3">
            <SkeletonBlock className="h-px w-full bg-white/10 rounded-none" />
          </div>

          <div className="px-2 py-1.5">
            <SkeletonBlock className="h-2.5 w-10 bg-white/10" />
          </div>
          <div className="space-y-1.5">
            <SidebarLine short />
            <SidebarLine />
            <SidebarLine short />
          </div>
        </div>

        <div className="border-t border-white/[0.08] p-3">
          <SkeletonBlock className="h-4 w-24 bg-white/10" />
        </div>
      </aside>

      <main className="flex-1 overflow-hidden">
        <div className="p-6 md:p-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="space-y-3">
              <SkeletonBlock className="h-8 w-48" />
              <SkeletonBlock className="h-4 w-80 max-w-[60vw]" />
            </div>
            <SkeletonBlock className="h-10 w-28" />
          </div>

          <div className="grid gap-4 md:grid-cols-4 mb-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
                <SkeletonBlock className="h-4 w-14" />
                <SkeletonBlock className="h-8 w-16" />
                <SkeletonBlock className="h-3 w-20" />
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
              <SkeletonBlock className="h-5 w-44" />
              <div className="grid gap-3 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="border border-gray-100 rounded-xl p-4 space-y-3">
                    <SkeletonBlock className="h-4 w-20" />
                    <SkeletonBlock className="h-5 w-40" />
                    <SkeletonBlock className="h-3 w-full" />
                    <SkeletonBlock className="h-3 w-2/3" />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
              <SkeletonBlock className="h-5 w-28" />
              <SkeletonBlock className="h-16 w-full" />
              <SkeletonBlock className="h-24 w-full" />
              <SkeletonBlock className="h-10 w-full" />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export function AdminAgendaSkeleton() {
  return (
    <div className="p-6 max-w-[980px] mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="space-y-3">
          <SkeletonBlock className="h-8 w-32" />
          <SkeletonBlock className="h-4 w-72" />
        </div>
        <SkeletonBlock className="h-10 w-32" />
      </div>

      <div className="grid gap-3 sm:grid-cols-4 mb-6">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3">
            <SkeletonBlock className="h-3.5 w-16" />
            <SkeletonBlock className="h-7 w-12" />
            <SkeletonBlock className="h-3 w-24" />
          </div>
        ))}
      </div>

      <SkeletonBlock className="h-24 w-full mb-6" />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        <div className="space-y-4">
          <SkeletonBlock className="h-5 w-40" />
          <div className="grid sm:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="border border-gray-200 rounded-xl bg-white p-4 space-y-3">
                <SkeletonBlock className="h-4 w-20" />
                <SkeletonBlock className="h-5 w-32" />
                <SkeletonBlock className="h-3 w-full" />
                <SkeletonBlock className="h-3 w-2/3" />
              </div>
            ))}
          </div>
          <SkeletonBlock className="h-11 w-full" />
        </div>

        <div className="border border-gray-200 rounded-xl bg-white p-5 space-y-4">
          <SkeletonBlock className="h-5 w-24" />
          <SkeletonBlock className="h-16 w-full" />
          <SkeletonBlock className="h-24 w-full" />
          <SkeletonBlock className="h-28 w-full" />
          <SkeletonBlock className="h-11 w-full" />
        </div>
      </div>
    </div>
  )
}

export function AdminSettingsSkeleton() {
  return (
    <div className="p-6 max-w-[920px] mx-auto">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="space-y-3">
          <SkeletonBlock className="h-8 w-32" />
          <SkeletonBlock className="h-4 w-80" />
        </div>
        <SkeletonBlock className="h-10 w-32" />
      </div>

      <div className="sticky top-0 z-10 bg-[#F4F5F7]/95 backdrop-blur-sm rounded-2xl border border-gray-200 p-3 mb-5">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-9 w-24 rounded-full" />
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <SkeletonBlock className="h-5 w-32" />
            <div className="grid gap-3 md:grid-cols-2">
              <SkeletonBlock className="h-10 w-full" />
              <SkeletonBlock className="h-10 w-full" />
              <SkeletonBlock className="h-24 w-full md:col-span-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminPageSkeleton({
  statCount = 4,
  sectionCount = 2,
  withSidebarPanel = false,
}) {
  return (
    <div className="p-6 max-w-[1100px] mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="space-y-3">
          <SkeletonBlock className="h-8 w-40" />
          <SkeletonBlock className="h-4 w-80 max-w-[60vw]" />
        </div>
        <SkeletonBlock className="h-10 w-28" />
      </div>

      <div className={`grid gap-3 ${statCount >= 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2 xl:grid-cols-3'} mb-6`}>
        {Array.from({ length: statCount }).map((_, idx) => (
          <div key={idx} className="rounded-2xl border border-gray-200 bg-white p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <SkeletonBlock className="h-10 w-10 rounded-xl" />
              <div className="space-y-2">
                <SkeletonBlock className="h-3 w-16" />
                <SkeletonBlock className="h-7 w-12" />
              </div>
            </div>
            <SkeletonBlock className="h-3 w-36" />
          </div>
        ))}
      </div>

      <div className={`grid gap-6 ${withSidebarPanel ? 'lg:grid-cols-[1fr_320px]' : ''}`}>
        <div className="space-y-5">
          {Array.from({ length: sectionCount }).map((_, idx) => (
            <div key={idx} className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
              <div className="space-y-2">
                <SkeletonBlock className="h-5 w-32" />
                <SkeletonBlock className="h-3 w-72" />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {Array.from({ length: 4 }).map((__, cardIdx) => (
                  <div key={cardIdx} className="rounded-xl border border-gray-100 p-4 space-y-3">
                    <SkeletonBlock className="h-4 w-20" />
                    <SkeletonBlock className="h-5 w-2/3" />
                    <SkeletonBlock className="h-3 w-full" />
                    <SkeletonBlock className="h-3 w-1/2" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {withSidebarPanel ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-16 w-full" />
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-10 w-full" />
          </div>
        ) : null}
      </div>
    </div>
  )
}
