export default function VitalInputField({
  label,
  name,
  value,
  onChange,
  type = "number",
  min,
  max,
  step = "any",
  unit,
  required = true,
  placeholder,
  icon: Icon,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 flex items-center justify-between text-xs font-semibold text-navy-800"
      >
        <span>{label}</span>
        {unit && <span className="font-normal text-slate-400">{unit}</span>}
      </label>
      <div className="input-wrapper">
        {Icon && <Icon className="input-icon" />}
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          min={min}
          max={max}
          step={step}
          required={required}
          placeholder={placeholder}
          className={Icon ? "input-field input-field-icon" : "input-field"}
        />
      </div>
    </div>
  );
}
