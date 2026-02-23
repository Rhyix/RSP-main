const Input = ({ label, className = '', ...props }) => {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>}
      <input
        className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 ${className}`}
        {...props}
      />
    </label>
  )
}

export default Input
