"use client";
import { useForm, type UseFormReturn } from "react-hook-form";
import { useRef, useState, useId } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UploadCloud, X, ChevronUp, ChevronDown } from "lucide-react";
export async function api(path: string, body?: unknown, method = "POST") {
  let r: Response;
  try {
    r = await fetch(
      `/api/v1/${path}`,
      body === undefined
        ? { cache: "no-store" }
        : {
            method,
            headers:
              body instanceof FormData
                ? {}
                : { "Content-Type": "application/json" },
            body: body instanceof FormData ? body : JSON.stringify(body),
          },
    );
  } catch {
    throw new Error("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }
  let j;
  try {
    j = await r.json();
  } catch {
    throw new Error("Máy chủ trả về dữ liệu chưa hợp lệ. Vui lòng thử lại.");
  }
  if (!r.ok)
    throw Object.assign(
      new Error(j.error?.message || "Không thể hoàn tất thao tác."),
      { fields: j.error?.fields, status: r.status },
    );
  return j.data;
}
export function useAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      path,
      body = {},
      method,
    }: {
      path: string;
      body?: unknown;
      method?: string;
    }) => api(path, body, method),
    onSuccess: async () => {
      await qc.invalidateQueries();
    },
  });
}
export function Action({
  path,
  body = {},
  children,
  variant = "",
  onDone,
}: {
  path: string;
  body?: unknown;
  children: React.ReactNode;
  variant?: string;
  onDone?: () => void;
}) {
  const m = useAction();
  return (
    <span className="action-wrap">
      <button
        className={variant}
        disabled={m.isPending}
        onClick={() => m.mutate({ path, body }, { onSuccess: onDone })}
      >
        {m.isPending ? "Đang xử lý…" : children}
      </button>
      {m.isError && (
        <span role="alert" className="error-text">
          {m.error.message}
        </span>
      )}
      {m.isSuccess && (
        <span role="status" className="success-text">
          Đã cập nhật.
        </span>
      )}
    </span>
  );
}
export type Field = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  min?: number;
  max?: number;
  hint?: string;
  options?: { value: string; label: string }[];
  wide?: boolean;
  privateImages?: boolean;
};
export function FormFields({
  fields,
  form,
  formId,
  onUploadPending,
}: {
  fields: Field[];
  form: UseFormReturn<any>;
  formId: string;
  onUploadPending?: (pending: boolean) => void;
}) {
  return (
    <div className="form-grid">
      {fields.map((f) => (
        <label
          className={`${f.wide ? "wide" : ""} ${f.type === "checkbox" ? "check-label" : ""}`}
          key={f.name}
          htmlFor={`${formId}-${f.name}`}
        >
          {f.type !== "checkbox" && (
            <span id={`${formId}-${f.name}-label`}>
              {f.label}
              {f.required && " *"}
            </span>
          )}
          {f.type === "textarea" ? (
            <textarea
              id={`${formId}-${f.name}`}
              aria-labelledby={`${formId}-${f.name}-label`}
              rows={4}
              aria-describedby={
                [
                  f.hint ? `${formId}-${f.name}-hint` : "",
                  form.formState.errors[f.name]
                    ? `${formId}-${f.name}-error`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-invalid={!!form.formState.errors[f.name]}
              {...form.register(f.name, {
                required: f.required ? "Vui lòng nhập thông tin." : false,
              })}
            />
          ) : f.type === "select" ? (
            <select
              aria-labelledby={`${formId}-${f.name}-label`}
              aria-invalid={!!form.formState.errors[f.name]}
              aria-describedby={
                [
                  f.hint ? `${formId}-${f.name}-hint` : "",
                  form.formState.errors[f.name]
                    ? `${formId}-${f.name}-error`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              id={`${formId}-${f.name}`}
              {...form.register(f.name, {
                required: f.required ? "Vui lòng chọn một mục." : false,
              })}
            >
              <option value="">Chọn…</option>
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : f.type === "upload" ? (
            <UploadControl
              inputId={`${formId}-${f.name}`}
              privateImages={
                f.privateImages ||
                f.name === "documentIds" ||
                f.name === "referenceIds"
              }
              onPendingChange={onUploadPending}
              ids={form.watch(f.name) || []}
              onChange={(ids) =>
                form.setValue(f.name, ids, { shouldDirty: true })
              }
            />
          ) : (
            <input
              id={`${formId}-${f.name}`}
              aria-labelledby={`${formId}-${f.name}-label`}
              type={f.type || "text"}
              min={f.min}
              max={f.max}
              aria-describedby={
                [
                  f.hint ? `${formId}-${f.name}-hint` : "",
                  form.formState.errors[f.name]
                    ? `${formId}-${f.name}-error`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-invalid={!!form.formState.errors[f.name]}
              {...form.register(f.name, {
                required: f.required ? "Vui lòng nhập thông tin." : false,
                ...(f.type === "number"
                  ? {
                      setValueAs: (v: string) => (v === "" ? null : Number(v)),
                    }
                  : {}),
                ...(f.min && f.type === "number"
                  ? {
                      min: {
                        value: f.min,
                        message: `Giá trị tối thiểu ${f.min}.`,
                      },
                    }
                  : {}),
              })}
            />
          )}{" "}
          {f.type === "checkbox" && (
            <span id={`${formId}-${f.name}-label`}>{f.label}</span>
          )}
          {f.hint && (
            <small id={`${formId}-${f.name}-hint`} className="field-hint">
              {f.hint}
            </small>
          )}
          {form.formState.errors[f.name] && (
            <span
              id={`${formId}-${f.name}-error`}
              role="alert"
              className="error-text"
            >
              {String(form.formState.errors[f.name]?.message)}
            </span>
          )}
        </label>
      ))}
    </div>
  );
}
export function DataForm({
  fields,
  initial = {},
  endpoint,
  onDone,
  label = "Lưu thay đổi",
  transform,
  children,
}: {
  fields: Field[];
  initial?: Record<string, any>;
  endpoint: string;
  onDone?: (data: any) => void;
  label?: string;
  transform?: (values: any) => any;
  children?: React.ReactNode;
}) {
  const formId = useId();
  const form = useForm<Record<string, any>>({ defaultValues: initial });
  const m = useAction();
  return (
    <form
      className="data-form"
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const data = transform ? transform(values) : values;
          const result = await m.mutateAsync({ path: endpoint, body: data });
          onDone?.(result);
        } catch (e: any) {
          if (e.fields)
            for (const [key, msg] of Object.entries(e.fields))
              form.setError(key, { message: (msg as string[]).join(" ") });
        }
      })}
    >
      <FormFields fields={fields} form={form} formId={formId} />
      {children}
      {m.isError && (
        <p role="alert" className="notice error">
          {m.error.message}
        </p>
      )}
      {m.isSuccess && (
        <p role="status" className="notice success">
          Đã lưu thành công.
        </p>
      )}
      <button disabled={m.isPending}>
        {m.isPending ? "Đang lưu…" : label}
      </button>
    </form>
  );
}
export function UploadControl({
  ids,
  onChange,
  privateImages = false,
  inputId,
  onPendingChange,
}: {
  inputId?: string;
  onPendingChange?: (pending: boolean) => void;
  ids: string[];
  onChange: (ids: string[]) => void;
  privateImages?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  async function files(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files;
    if (!f?.length) return;
    if (f.length + ids.length > 8) {
      setError("Tối đa 8 ảnh.");
      return;
    }
    setPending(true);
    onPendingChange?.(true);
    setError("");
    const data = new FormData();
    Array.from(f).forEach((x) => data.append("files", x));
    data.set("private", String(privateImages));
    try {
      const assets = await api("uploads", data);
      onChange([...ids, ...assets.map((a: any) => a.id)]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setPending(false);
      onPendingChange?.(false);
      if (ref.current) ref.current.value = "";
    }
  }
  function move(i: number, offset: number) {
    const copy = [...ids];
    [copy[i], copy[i + offset]] = [copy[i + offset], copy[i]];
    onChange(copy);
  }
  return (
    <div className="upload-control">
      <input
        id={inputId}
        ref={ref}
        aria-label="Chọn ảnh để tải lên"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={pending}
        onChange={files}
      />
      <p>
        <UploadCloud size={18} />
        {pending
          ? "Đang tối ưu và tải ảnh…"
          : "JPEG, PNG, WebP · tối đa 8 ảnh, 8 MB/ảnh"}
      </p>
      {privateImages && (
        <small>Ảnh riêng tư, chỉ người tham gia được phép truy cập.</small>
      )}
      <div className="upload-list">
        {ids.map((id, i) => (
          <div key={id}>
            <img src={`/api/v1/media/${id}?thumb`} alt={`Ảnh ${i + 1}`} />
            <span>{i === 0 ? "Ảnh bìa" : `Ảnh ${i + 1}`}</span>
            <div>
              <button
                type="button"
                className="icon-button"
                disabled={i === 0}
                aria-label={`Đưa ảnh ${i + 1} lên trước`}
                onClick={() => move(i, -1)}
              >
                <ChevronUp size={16} />
              </button>
              <button
                type="button"
                className="icon-button"
                disabled={i === ids.length - 1}
                aria-label={`Đưa ảnh ${i + 1} xuống sau`}
                onClick={() => move(i, 1)}
              >
                <ChevronDown size={16} />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label={`Bỏ ảnh ${i + 1}`}
                onClick={() => onChange(ids.filter((x) => x !== id))}
              >
                <X size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      {error && (
        <span className="error-text" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
export function Confirm({
  trigger,
  title,
  children,
  onConfirm,
  pending = false,
  disabled = false,
  onOpen,
  onClose,
  confirmDisabled = false,
}: {
  trigger: string;
  title: string;
  children: React.ReactNode;
  onConfirm: () => Promise<unknown>;
  pending?: boolean;
  disabled?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
  confirmDisabled?: boolean;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  return (
    <>
      <button
        disabled={disabled || pending}
        onClick={() => {
          setError("");
          onOpen?.();
          ref.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}>
        <h2 id={titleId}>{title}</h2>
        {children}
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        <div className="button-row">
          <button className="secondary" onClick={() => ref.current?.close()}>
            Quay lại
          </button>
          <button
            disabled={pending || confirmDisabled}
            onClick={async () => {
              try {
                await onConfirm();
                ref.current?.close();
              } catch (e: any) {
                setError(e.message);
              }
            }}
          >
            {pending ? "Đang xử lý…" : "Xác nhận"}
          </button>
        </div>
      </dialog>
    </>
  );
}
