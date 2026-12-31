import { createElement, useId, type ComponentProps, type ReactNode } from 'react';
import { appName, logo } from '../tokens/index.ts';

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

const BUTTON = {
  primary: 'rt-button',
  outline: 'rt-button rt-button-outline',
  /** Đặt trên ảnh hoặc nền xanh đậm. */
  light: 'rt-button rt-button-light',
  /** Nút bật tắt: đặt `aria-pressed` và đổi cả chữ, ví dụ "Chọn" thành "✓ Đã chọn". */
  small: 'rt-button-small',
  /** Không viền, không nền. */
  plain: 'rt-button-plain',
  /** Đỏ, chỉ dành cho khẩn cấp (BA 12.1). */
  danger: 'rt-button rt-button-danger',
};
export interface ButtonLook {
  look?: keyof typeof BUTTON;
  full?: boolean;
}

/** Cho thẻ liên kết trông như nút. */
export const buttonClass = ({ look = 'primary', full }: ButtonLook = {}) => classes(BUTTON[look], full && 'rt-full');

export function Button({ look, full, className, ...rest }: ButtonLook & ComponentProps<'button'>) {
  return <button type="button" {...rest} className={classes(buttonClass({ look, full }), className)} />;
}

export interface ChoiceGroupProps<Value extends string | number> {
  legend: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}
export function ChoiceGroup<Value extends string | number>({ legend, options, value, onChange }: ChoiceGroupProps<Value>) {
  return (
    <fieldset className="rt-choice">
      <legend>{legend}</legend>
      <div>
        {options.map((option) => (
          <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
    </fieldset>
  );
}

/** `selected` chỉ vẽ viền. Trong thẻ phải có chữ báo đang chọn, thường là nút "✓ Đã chọn". */
export function Card({ selected, className, ...rest }: { selected?: boolean } & ComponentProps<'div'>) {
  return <div {...rest} className={classes('rt-card', selected && 'rt-card-selected', className)} />;
}

export function Tag({ tone = 'accent', children }: { tone?: 'accent' | 'warning' | 'danger'; children: ReactNode }) {
  return <span className={classes('rt-tag', tone !== 'accent' && `rt-tag-${tone}`)}>{children}</span>;
}

/** Hiện ra sau một thao tác thì thêm role="status" để máy đọc màn hình đọc lên. */
export function Notice({ tone = 'warning', className, ...rest }: { tone?: 'warning' | 'success' | 'danger' } & ComponentProps<'div'>) {
  return <div {...rest} className={classes('rt-notice', tone !== 'warning' && `rt-notice-${tone}`, className)} />;
}

export type FieldProps = { label: string; hint?: string; error?: string } & (
  | ({ as?: 'input' } & ComponentProps<'input'>)
  | ({ as: 'select' } & ComponentProps<'select'>)
  | ({ as: 'textarea' } & ComponentProps<'textarea'>)
);
export function Field({ label, hint, error, as = 'input', ...rest }: FieldProps) {
  const auto = useId();
  const id = rest.id ?? auto;
  const describedBy = classes(hint && `${id}-hint`, error && `${id}-error`, rest['aria-describedby']);
  return (
    <div className="rt-field">
      <label htmlFor={id}>{label}</label>
      {createElement(as, { ...rest, id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy || undefined })}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && <span id={`${id}-error`} className="rt-field-error" role="alert">{error}</span>}
    </div>
  );
}

export function Checkbox({ children, ...rest }: Omit<ComponentProps<'input'>, 'type'>) {
  return <label className="rt-checkbox"><input {...rest} type="checkbox" /><span>{children}</span></label>;
}

export function Logo({ onPhoto }: { onPhoto?: boolean }) {
  return (
    <span className={classes('rt-logo', onPhoto && 'rt-logo-on-photo')}>
      <svg viewBox={logo.viewBox} aria-hidden="true"><circle {...logo.sun} /><path fill="currentColor" d={logo.road} /></svg>
      {appName}
    </span>
  );
}
