export function FormField({ name, label, error, children }) {
  return <div className="form-field"><label htmlFor={name}>{label}</label>{children}{error && <p className="field-error" id={`${name}-error`}>{error}</p>}</div>;
}
