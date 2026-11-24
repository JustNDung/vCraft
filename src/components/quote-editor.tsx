"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { quoteSchema } from "@/lib/schemas";
import { vietnamInputDateTime } from "@/lib/format";
import { api, FormFields, useAction, type Field } from "./forms";
import { PageTitle } from "./ui";
import { QuoteBrief } from "./quote-brief";

const stages = [
  {
    title: "Ý tưởng sản phẩm",
    description:
      "Chọn loại sản phẩm và mô tả để xưởng hiểu đúng mong muốn của bạn.",
    names: [
      "title",
      "categoryId",
      "productId",
      "preferredWorkshopId",
      "specifications",
      "customization",
    ],
  },
  {
    title: "Số lượng & thời hạn",
    description:
      "Xác định số lượng, nơi giao và thời điểm kết thúc nhận báo giá.",
    names: [
      "quantity",
      "unit",
      "deliveryDate",
      "biddingDeadline",
      "destination",
      "budgetMin",
      "budgetMax",
    ],
  },
  {
    title: "Liên hệ & ảnh",
    description:
      "Các xưởng được mời sẽ dùng thông tin này để chuẩn bị phương án phù hợp.",
    names: ["contactName", "contactPhone", "mediaIds"],
  },
  {
    title: "Xem lại yêu cầu",
    description:
      "Kiểm tra toàn bộ thông tin trước khi gửi lời mời đến các xưởng.",
    names: [],
  },
];

export function QuoteEditor({
  d,
  query = {},
  existing,
}: {
  d: any;
  query?: Record<string, string | undefined>;
  existing?: any;
}) {
  const router = useRouter();
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<any>(existing || null);
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const save = useAction();
  const reference = d.referenceProducts.find(
    (p: any) => p.id === query.product,
  );
  const form = useForm<any>({
    resolver: zodResolver(quoteSchema),
    defaultValues: existing
      ? {
          ...existing,
          deliveryDate: new Date(existing.deliveryDate)
            .toISOString()
            .slice(0, 10),
          biddingDeadline: vietnamInputDateTime(existing.biddingDeadline),
          mediaIds:
            existing.media?.map((m: any) => m.assetId) ||
            existing.mediaIds ||
            [],
        }
      : {
          title: "",
          categoryId: query.category || reference?.categoryId || "",
          productId: query.product || "",
          preferredWorkshopId: query.workshop || reference?.workshopId || "",
          specifications: "",
          customization: "",
          quantity: 500,
          unit: "chiếc",
          deliveryDate: new Date(Date.now() + 30 * 86400000)
            .toISOString()
            .slice(0, 10),
          biddingDeadline: vietnamInputDateTime(
            new Date(Date.now() + 7 * 86400000),
          ),
          destination: "",
          budgetMin: null,
          budgetMax: null,
          contactName: d.me.name,
          contactPhone: d.me.phone || "",
          mediaIds: [],
        },
  });
  const categoryId = form.watch("categoryId");
  const productId = form.watch("productId");
  const products = d.referenceProducts.filter(
    (p: any) => p.categoryId === categoryId,
  );
  const workshops = d.approvedWorkshops.filter((w: any) =>
    w.specialties.some((s: any) => s.categoryId === categoryId),
  );
  useEffect(() => {
    if (
      form.getValues("productId") &&
      !d.referenceProducts.some(
        (p: any) =>
          p.id === form.getValues("productId") && p.categoryId === categoryId,
      )
    )
      form.setValue("productId", "", { shouldDirty: true });
    if (
      form.getValues("preferredWorkshopId") &&
      !d.approvedWorkshops.some(
        (w: any) =>
          w.id === form.getValues("preferredWorkshopId") &&
          w.specialties.some((s: any) => s.categoryId === categoryId),
      )
    )
      form.setValue("preferredWorkshopId", "", { shouldDirty: true });
  }, [categoryId, d.referenceProducts, d.approvedWorkshops, form]);
  useEffect(() => {
    const product = d.referenceProducts.find((p: any) => p.id === productId);
    if (product && !form.getValues("preferredWorkshopId"))
      form.setValue("preferredWorkshopId", product.workshopId);
  }, [productId, d.referenceProducts, form]);

  const fields: Field[] = [
    { name: "title", label: "Tên yêu cầu", required: true, wide: true },
    {
      name: "categoryId",
      label: "Loại sản phẩm",
      type: "select",
      required: true,
      options: d.categories
        .filter((c: any) => c.active)
        .map((c: any) => ({ value: c.id, label: c.name })),
    },
    {
      name: "productId",
      label: "Sản phẩm tham chiếu",
      type: "select",
      options: products.map((p: any) => ({ value: p.id, label: p.name })),
      hint: "Không bắt buộc. Chỉ hiển thị sản phẩm thuộc loại đã chọn.",
    },
    {
      name: "preferredWorkshopId",
      label: "Xưởng ưu tiên",
      type: "select",
      options: workshops.map((w: any) => ({ value: w.id, label: w.name })),
      hint: "Không bắt buộc. Xưởng có chuyên môn phù hợp; các xưởng phù hợp khác vẫn có thể nhận lời mời.",
    },
    {
      name: "specifications",
      label: "Quy cách, chất liệu, kích thước",
      type: "textarea",
      required: true,
      wide: true,
      hint: "Ít nhất 15 ký tự. Ví dụ: cốc gốm 300 ml, men sáng, đóng hộp riêng.",
    },
    {
      name: "customization",
      label: "Yêu cầu tùy chỉnh / in logo",
      type: "textarea",
      wide: true,
    },
    {
      name: "quantity",
      label: "Tổng số lượng",
      type: "number",
      required: true,
      min: 1,
      max: 1000000,
    },
    { name: "unit", label: "Đơn vị", required: true },
    {
      name: "deliveryDate",
      label: "Ngày cần giao",
      type: "date",
      required: true,
    },
    {
      name: "biddingDeadline",
      label: "Hạn nhận báo giá",
      type: "datetime-local",
      required: true,
      hint: "Giờ Việt Nam (UTC+7). Sau thời điểm này, xưởng không thể gửi hoặc sửa báo giá.",
    },
    {
      name: "destination",
      label: "Địa điểm giao hàng",
      required: true,
      wide: true,
    },
    {
      name: "budgetMin",
      label: "Ngân sách tối thiểu (VND)",
      type: "number",
      min: 0,
      hint: "Không bắt buộc. Tổng ngân sách cho toàn bộ yêu cầu.",
    },
    {
      name: "budgetMax",
      label: "Ngân sách tối đa (VND)",
      type: "number",
      min: 0,
    },
    { name: "contactName", label: "Người liên hệ", required: true },
    {
      name: "contactPhone",
      label: "Số điện thoại",
      type: "tel",
      required: true,
    },
    {
      name: "mediaIds",
      label: "Ảnh tham chiếu riêng tư",
      type: "upload",
      privateImages: true,
      wide: true,
    },
  ];
  function go(next: number) {
    setError("");
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  function showErrors(errors: any) {
    const first = stages.findIndex((s) => s.names.some((name) => errors[name]));
    if (first >= 0) {
      go(first);
      const name = stages[first].names.find((name) => errors[name]);
      if (name) requestAnimationFrame(() => form.setFocus(name));
    }
  }
  async function review(values: any) {
    setError("");
    try {
      const result = await save.mutateAsync({
        path: `quotes${saved ? "/" + saved.id : ""}`,
        body: {
          ...values,
          productId: values.productId || null,
          preferredWorkshopId: values.preferredWorkshopId || null,
        },
      });
      setSaved(result);
      setSummary(result);
      go(3);
    } catch (e: any) {
      if (e.fields) {
        for (const [name, messages] of Object.entries(e.fields))
          form.setError(name, { message: (messages as string[]).join(" ") });
        showErrors(e.fields);
      }
      setError(e.message);
    }
  }
  const busy = save.isPending || sending || uploading;
  return (
    <>
      <PageTitle
        title={
          existing ? "Chỉnh sửa yêu cầu" : "Kể cho xưởng về ý tưởng của bạn"
        }
        description="Chuẩn bị yêu cầu theo từng bước. Bạn sẽ xem lại đầy đủ trước khi gửi."
      />
      <nav aria-label="Các bước tạo yêu cầu">
        <ol className="quote-steps">
          {stages.map((s, i) => (
            <li key={s.title} aria-current={step === i ? "step" : undefined}>
              <span>{i + 1}</span>
              {s.title}
            </li>
          ))}
        </ol>
      </nav>
      <section className="panel quote-editor">
        <p className="subtle" role="status">
          Bước {step + 1} / 4
          {step === 3 ? " · Bản nháp đã được lưu" : " · Chưa gửi đến xưởng"}
        </p>
        <h2 ref={heading} tabIndex={-1}>
          {stages[step].title}
        </h2>
        <p>{stages[step].description}</p>
        {step === 3 && summary ? (
          <>
            <h3>{summary.title}</h3>
            <QuoteBrief
              quote={summary}
              categoryName={
                d.categories.find((c: any) => c.id === summary.categoryId)?.name
              }
              productName={
                d.referenceProducts.find((p: any) => p.id === summary.productId)
                  ?.name
              }
              workshopName={
                d.approvedWorkshops.find(
                  (w: any) => w.id === summary.preferredWorkshopId,
                )?.name
              }
            />
            <p className="notice">
              Các xưởng đã duyệt và cùng chuyên môn sẽ nhận lời mời. Công suất
              khai báo chỉ mang tính tham khảo cho đến khi có báo giá. Gửi yêu
              cầu chưa phải là chốt đơn.
            </p>
            <div className="button-row">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => go(0)}
              >
                Tiếp tục sửa
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setSending(true);
                  setError("");
                  try {
                    await api(`quotes/${summary.id}/submit`, {});
                    router.push(`/tai-khoan/yeu-cau-bao-gia/${summary.id}`);
                  } catch (e: any) {
                    setError(e.message);
                  } finally {
                    setSending(false);
                  }
                }}
              >
                {sending ? "Đang gửi…" : "Gửi đến các xưởng phù hợp"}
              </button>
              {!busy && (
                <Link href={`/tai-khoan/yeu-cau-bao-gia/${summary.id}`}>
                  Giữ bản nháp
                </Link>
              )}
            </div>
          </>
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (busy) return;
              if (step < 2) {
                void form
                  .trigger(stages[step].names, { shouldFocus: true })
                  .then((valid) => {
                    if (valid) go(step + 1);
                  });
              } else void form.handleSubmit(review, showErrors)(event);
            }}
          >
            <FormFields
              fields={fields.filter((f) => stages[step].names.includes(f.name))}
              form={form}
              formId={id}
              onUploadPending={setUploading}
            />
            <div className="button-row quote-form-actions">
              {step > 0 && (
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => go(step - 1)}
                >
                  Quay lại
                </button>
              )}
              <button disabled={busy}>
                {uploading
                  ? "Đang tải ảnh…"
                  : save.isPending
                    ? "Đang lưu…"
                    : step === 2
                      ? "Lưu nháp & xem lại"
                      : "Tiếp tục"}
              </button>
            </div>
            <p className="subtle">
              Thông tin chỉ được lưu thành bản nháp sau bước Liên hệ & ảnh.
            </p>
          </form>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
      </section>
    </>
  );
}
