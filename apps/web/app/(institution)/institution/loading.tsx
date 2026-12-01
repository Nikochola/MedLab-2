// Shown instantly while a portal page loads, so a click in the sidebar always responds.
export default function InstitutionLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="h-8 w-56 rounded-[8px] bg-[#F1F2F5]" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-[104px] rounded-[16px] bg-[#F4F6FA]" />)}
      </div>
      <div className="mt-6 h-72 rounded-[16px] bg-[#F4F6FA]" />
    </div>
  )
}
