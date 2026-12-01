"use client";

import { Check, LogIn, LogOut, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAppMode } from "@/components/app-mode-provider";
import { EditorialHero, Masthead, SectionNo } from "@/components/editorial";
import { InfoTip } from "@/components/info-tip";
import { PageFooter } from "@/components/page-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ApiError,
  clearSession,
  deleteMemory,
  listMemories,
  storeUser,
  testModelConnection,
  updateProfile,
  type ModelTestResult,
} from "@/lib/api";
import {
  deleteDemoMemory,
  loadDemoMemories,
  loadDemoProfile,
  saveDemoProfile,
} from "@/lib/demo-store";
import { formatRelativeTime } from "@/lib/format";
import {
  MODEL_PROVIDERS,
  clearModelConfig,
  defaultModelConfig,
  loadModelConfig,
  maskKey,
  providerPreset,
  saveModelConfig,
  validateModelConfig,
  type ModelConfig as ModelAccessConfig,
} from "@/lib/model-config";
import type { Memory, PatientProfile } from "@/lib/types";

type FormState = {
  birthYear: string;
  sex: string;
  height: string;
  weight: string;
  allergies: string;
  conditions: string;
  medications: string;
  smoker: string;
  summary: string;
};

function toForm(profile: PatientProfile | null | undefined): FormState {
  return {
    birthYear: profile?.birth_year ? String(profile.birth_year) : "",
    sex: profile?.sex ?? "",
    height: profile?.height_cm ? String(profile.height_cm) : "",
    weight: profile?.weight_kg ? String(profile.weight_kg) : "",
    allergies: (profile?.allergies ?? []).join("、"),
    conditions: (profile?.conditions ?? []).join("、"),
    medications: (profile?.medications ?? []).join("、"),
    smoker: profile?.smoker ?? "",
    summary: profile?.summary ?? "",
  };
}

function splitList(value: string): string[] {
  return value
    .split(/[、,，;；\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12);
}

const labelClass = "mb-1.5 block font-ui text-[12.5px] text-muted";
const selectClass =
  "control h-10 w-full px-3 text-[12.5px] text-ink focus:border-brand/40 focus:outline-none";

export default function SettingsPage() {
  const router = useRouter();
  const { mode, user, health } = useAppMode();
  const isLive = mode === "live";
  const [form, setForm] = useState<FormState>(() =>
    toForm(isLive ? (user?.profile ?? null) : loadDemoProfile()),
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [model, setModel] = useState<ModelAccessConfig>(defaultModelConfig);
  const [modelSaved, setModelSaved] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [modelTest, setModelTest] = useState<ModelTestResult | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    const stored = loadModelConfig();
    if (stored) {
      setModel(stored);
      setModelSaved(true);
    }
  }, []);

  useEffect(() => {
    setForm(toForm(isLive ? (user?.profile ?? null) : loadDemoProfile()));
  }, [isLive, user]);

  useEffect(() => {
    if (mode === "checking") return;
    let cancelled = false;
    setMemories(null);
    setMemoryError(null);
    const request = isLive ? listMemories() : Promise.resolve(loadDemoMemories());
    request
      .then((list) => {
        if (!cancelled) setMemories(list);
      })
      .catch(() => {
        if (!cancelled) {
          setMemories([]);
          setMemoryError("无法加载长期记忆");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mode, isLive]);

  const update = (key: keyof FormState, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
  };

  const save = async () => {
    setError(null);
    setSaved(false);
    const birthYear = form.birthYear ? Number(form.birthYear) : null;
    const height = form.height ? Number(form.height) : null;
    const weight = form.weight ? Number(form.weight) : null;

    if (
      birthYear != null &&
      (!Number.isFinite(birthYear) || birthYear < 1900 || birthYear > new Date().getFullYear())
    ) {
      setError("请填写有效的出生年份");
      return;
    }
    if (height != null && (!Number.isFinite(height) || height < 80 || height > 250)) {
      setError("身高需在 80–250 cm 之间");
      return;
    }
    if (weight != null && (!Number.isFinite(weight) || weight < 20 || weight > 300)) {
      setError("体重需在 20–300 kg 之间");
      return;
    }

    const payload: PatientProfile = {
      birth_year: birthYear,
      sex: (form.sex || null) as PatientProfile["sex"],
      height_cm: height,
      weight_kg: weight,
      allergies: splitList(form.allergies),
      conditions: splitList(form.conditions),
      medications: splitList(form.medications),
      smoker: (form.smoker || null) as PatientProfile["smoker"],
      summary: form.summary.trim() || null,
    };

    if (!isLive) {
      saveDemoProfile(payload);
      setForm(toForm(payload));
      setSaved(true);
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile(payload);
      if (user) storeUser({ ...user, profile: updated });
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof ApiError ? saveError.message : "保存失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  };

  const removeMemory = async (memory: Memory) => {
    if (removingId) return;
    setMemoryError(null);
    setRemovingId(memory.id);
    const previous = memories ?? [];
    setMemories(previous.filter((item) => item.id !== memory.id));
    try {
      if (isLive) await deleteMemory(memory.id);
      else deleteDemoMemory(memory.id);
    } catch {
      setMemories(previous);
      setMemoryError("删除失败，请稍后重试");
    } finally {
      setRemovingId(null);
    }
  };

  const updateModel = (patch: Partial<ModelAccessConfig>) => {
    setModel((previous) => ({ ...previous, ...patch }));
    setModelSaved(false);
    setModelError(null);
    setModelTest(null);
  };

  const selectProvider = (id: string) => {
    const preset = providerPreset(id);
    setModel((previous) => ({
      ...previous,
      provider: id,
      baseUrl: preset?.baseUrl ?? "",
      model: preset?.models[0]?.id ?? "",
      vision: preset?.models[0]?.vision ?? preset?.vision ?? null,
    }));
    setModelSaved(false);
    setModelError(null);
    setModelTest(null);
  };

  const selectModelName = (value: string) => {
    const preset = providerPreset(model.provider);
    const match = preset?.models.find((option) => option.id === value);
    updateModel({ model: value, vision: match ? match.vision : null });
  };

  const saveAccess = () => {
    const invalid = validateModelConfig(model);
    if (invalid) {
      setModelError(invalid);
      return;
    }
    const normalized: ModelAccessConfig = {
      ...model,
      apiKey: model.apiKey.trim(),
      baseUrl: model.baseUrl.trim(),
      model: model.model.trim(),
    };
    saveModelConfig(normalized);
    setModel(normalized);
    setModelSaved(true);
    setModelError(null);
    setModelTest(null);
  };

  const clearAccess = () => {
    clearModelConfig();
    setModel(defaultModelConfig());
    setModelSaved(false);
    setModelError(null);
    setModelTest(null);
  };

  const testAccess = async () => {
    if (!isLive) {
      setModelError("请先登录，再测试模型连接");
      return;
    }
    const invalid = validateModelConfig(model);
    if (invalid) {
      setModelError(invalid);
      return;
    }
    setTesting(true);
    setModelError(null);
    setModelTest(null);
    try {
      const result = await testModelConnection({
        ...model,
        apiKey: model.apiKey.trim(),
        baseUrl: model.baseUrl.trim(),
        model: model.model.trim(),
      });
      setModelTest(result);
      if (result.ok) {
        setModel((previous) => ({ ...previous, vision: result.vision }));
      }
    } catch (error) {
      setModelError(error instanceof ApiError ? error.message : "测试失败，请稍后重试");
    } finally {
      setTesting(false);
    }
  };

  const logout = () => {
    clearSession();
    router.push("/login");
  };

  const pagePadding = "px-4 sm:px-10 xl:px-16";

  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      <div className={`min-h-0 flex-1 overflow-y-auto ${pagePadding}`}>
        <Masthead
          label="Super-Doctor · 设置"
          tip="档案只用于问诊上下文与风险提示，不会用于诊断。"
        />
        <EditorialHero title={<>你的档案，<em>你说了算</em>。</>} />

        <div className="grid grid-cols-1 gap-x-14 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>01</SectionNo>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif text-[18px] font-bold text-ink">患者档案</h2>
                  <div className="flex items-center gap-3">
                    {saved ? (
                      <span className="inline-flex items-center gap-1 text-[12.5px] text-muted">
                        <Check className="size-3 text-brand" aria-hidden />
                        已保存
                      </span>
                    ) : null}
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => void save()}
                      loading={saving}
                      className="h-8"
                    >
                      <Save className="size-3" aria-hidden />
                      保存档案
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="birthYear" className={labelClass}>
                      出生年份
                    </label>
                    <Input
                      id="birthYear"
                      inputMode="numeric"
                      value={form.birthYear}
                      onChange={(event) => update("birthYear", event.target.value)}
                      placeholder="例如 1992"
                    />
                  </div>
                  <div>
                    <label htmlFor="sex" className={labelClass}>
                      生理性别
                    </label>
                    <select
                      id="sex"
                      className={selectClass}
                      value={form.sex}
                      onChange={(event) => update("sex", event.target.value)}
                    >
                      <option value="">未填写</option>
                      <option value="female">女</option>
                      <option value="male">男</option>
                      <option value="other">其他</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="height" className={labelClass}>
                      身高（cm）
                    </label>
                    <Input
                      id="height"
                      inputMode="decimal"
                      value={form.height}
                      onChange={(event) => update("height", event.target.value)}
                      placeholder="例如 165"
                    />
                  </div>
                  <div>
                    <label htmlFor="weight" className={labelClass}>
                      体重（kg）
                    </label>
                    <Input
                      id="weight"
                      inputMode="decimal"
                      value={form.weight}
                      onChange={(event) => update("weight", event.target.value)}
                      placeholder="例如 58.4"
                    />
                  </div>
                </div>

                <div className="mt-3 grid gap-3">
                  <div>
                    <label htmlFor="allergies" className={labelClass}>
                      过敏史
                    </label>
                    <Input
                      id="allergies"
                      value={form.allergies}
                      onChange={(event) => update("allergies", event.target.value)}
                      placeholder="例如 青霉素、磺胺类"
                    />
                  </div>
                  <div>
                    <label htmlFor="conditions" className={labelClass}>
                      基础疾病
                    </label>
                    <Input
                      id="conditions"
                      value={form.conditions}
                      onChange={(event) => update("conditions", event.target.value)}
                      placeholder="例如 高血压（1 级）"
                    />
                  </div>
                  <div>
                    <label htmlFor="medications" className={labelClass}>
                      长期用药
                    </label>
                    <Input
                      id="medications"
                      value={form.medications}
                      onChange={(event) => update("medications", event.target.value)}
                      placeholder="例如 氨氯地平 5mg 每日一次"
                    />
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="smoker" className={labelClass}>
                      吸烟情况
                    </label>
                    <select
                      id="smoker"
                      className={selectClass}
                      value={form.smoker}
                      onChange={(event) => update("smoker", event.target.value)}
                    >
                      <option value="">未填写</option>
                      <option value="never">从不吸烟</option>
                      <option value="former">已戒烟</option>
                      <option value="current">目前吸烟</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="summary" className={labelClass}>
                      补充说明
                    </label>
                    <Input
                      id="summary"
                      value={form.summary}
                      onChange={(event) => update("summary", event.target.value)}
                      placeholder="例如 家庭血压多在 128/82 mmHg"
                    />
                  </div>
                </div>

                {error ? (
                  <p
                    role="alert"
                    className="mt-3 border-l-2 border-line-strong pl-3 text-[12.5px] leading-[1.7] text-ink"
                  >
                    {error}
                  </p>
                ) : null}
              </div>
            </section>

            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>02</SectionNo>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-[18px] font-bold text-ink">长期记忆</h2>

                {memories === null ? (
                  <div className="mt-4 space-y-2" aria-label="正在加载长期记忆">
                    <div className="skeleton h-3 w-2/3" />
                    <div className="skeleton h-3 w-1/2" />
                  </div>
                ) : memories.length === 0 ? (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <p className="text-[13px] text-muted">还没有记住任何事</p>
                    <Link
                      href="/consult"
                      className="rounded-[8px] border border-line px-3 py-1.5 text-[12.5px] text-ink transition-colors hover:border-line-strong"
                    >
                      开始问诊
                    </Link>
                  </div>
                ) : (
                  <ul className="mt-2">
                    {memories.map((memory) => (
                      <li
                        key={memory.id}
                        className="flex items-start gap-3 border-b border-dashed border-line py-3 last:border-b-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] leading-[1.7] text-ink">
                            {memory.content}
                          </p>
                          <p className="mt-0.5 text-[12.5px] text-faint">
                            记录于 {formatRelativeTime(memory.created_at)}
                            {memory.last_used_at
                              ? ` · 最近使用 ${formatRelativeTime(memory.last_used_at)}`
                              : " · 尚未使用"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeMemory(memory)}
                          disabled={removingId === memory.id}
                          aria-label={`删除记忆：${memory.content}`}
                          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {memoryError ? (
                  <p role="status" className="mt-2 text-[12.5px] text-muted">
                    {memoryError}
                  </p>
                ) : null}
              </div>
            </section>

            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>03</SectionNo>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-serif text-[18px] font-bold text-ink">模型接入</h2>
                    <InfoTip text="API Key 只保存在本机浏览器，不会写入服务端数据库或日志；调用模型时随请求临时携带。" />
                  </div>
                  {modelSaved ? (
                    <span className="inline-flex items-center gap-1 text-[12.5px] text-muted">
                      <Check className="size-3 text-brand" aria-hidden />
                      已保存
                    </span>
                  ) : null}
                </div>

                {!model.apiKey.trim() && !(isLive && health?.model_mode === "live") ? (
                  <p className="mt-1 text-[12.5px] text-muted">接入模型后启用完整功能</p>
                ) : null}
                {!model.apiKey.trim() && isLive && health?.model_mode === "live" ? (
                  <p className="mt-1 text-[12.5px] text-muted">当前使用部署者默认模型</p>
                ) : null}

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="modelProvider" className={labelClass}>
                      厂商
                    </label>
                    <select
                      id="modelProvider"
                      className={selectClass}
                      value={model.provider}
                      onChange={(event) => selectProvider(event.target.value)}
                    >
                      {MODEL_PROVIDERS.map((provider) => (
                        <option key={provider.id} value={provider.id}>
                          {provider.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="modelName" className={labelClass}>
                      模型名
                    </label>
                    <Input
                      id="modelName"
                      list="model-suggestions"
                      value={model.model}
                      onChange={(event) => selectModelName(event.target.value)}
                      placeholder="例如 glm-4.6"
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <datalist id="model-suggestions">
                      {providerPreset(model.provider)?.models.map((option) => (
                        <option key={option.id} value={option.id} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="mt-3">
                  <label htmlFor="modelBaseUrl" className={labelClass}>
                    Base URL
                  </label>
                  <Input
                    id="modelBaseUrl"
                    value={model.baseUrl}
                    onChange={(event) => updateModel({ baseUrl: event.target.value })}
                    placeholder="https://…/v1"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>

                <div className="mt-3">
                  <label htmlFor="modelKey" className={labelClass}>
                    API Key
                  </label>
                  <Input
                    id="modelKey"
                    type="password"
                    value={model.apiKey}
                    onChange={(event) => updateModel({ apiKey: event.target.value })}
                    placeholder="粘贴 API Key，只保存在本机浏览器"
                    autoComplete="new-password"
                    spellCheck={false}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={saveAccess}
                    className="h-8"
                  >
                    保存接入
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void testAccess()}
                    loading={testing}
                    className="h-8"
                  >
                    测试连接
                  </Button>
                  {model.apiKey || modelSaved ? (
                    <button
                      type="button"
                      onClick={clearAccess}
                      className="text-[12.5px] text-muted transition-colors hover:text-ink"
                    >
                      清除接入
                    </button>
                  ) : null}
                </div>

                {modelTest ? (
                  <p className="mt-3 text-[12.5px] text-ink">
                    {modelTest.message}
                    {modelTest.ok ? ` · ${modelTest.latency_ms} ms` : ""}
                  </p>
                ) : null}
                {modelError ? (
                  <p
                    role="alert"
                    className="mt-2 border-l-2 border-line-strong pl-3 text-[12.5px] leading-[1.7] text-ink"
                  >
                    {modelError}
                  </p>
                ) : null}
                {modelSaved ? (
                  <p className="mt-2 text-[12.5px] text-faint">
                    已接入 {providerPreset(model.provider)?.name ?? model.provider} ·{" "}
                    {maskKey(model.apiKey)}
                  </p>
                ) : null}
              </div>
            </section>
          </div>

          <div>
            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>04</SectionNo>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-[18px] font-bold text-ink">账号</h2>
                {user ? (
                  <>
                    <div className="mt-3 flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-ui text-[12.5px] font-semibold text-canvas">
                        {user.display_name?.slice(0, 1) || "访"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-ink">
                          {user.display_name}
                        </p>
                        <p className="truncate text-[12.5px] text-muted">{user.email}</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={logout}
                      className="mt-3 h-8"
                    >
                      <LogOut className="size-3" aria-hidden />
                      退出登录
                    </Button>
                  </>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <p className="text-[13px] text-muted">未登录</p>
                    <Link
                      href="/login"
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line px-3 text-[12.5px] text-ink transition-colors hover:border-line-strong"
                    >
                      <LogIn className="size-3" aria-hidden />
                      登录账户
                    </Link>
                  </div>
                )}
              </div>
            </section>

            <section className="flex items-start gap-5 border-b border-line py-6">
              <SectionNo>05</SectionNo>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-[18px] font-bold text-ink">关于</h2>
                <dl className="mt-2">
                  <div className="flex items-center justify-between gap-3 border-b border-dashed border-line py-2 text-[13px]">
                    <dt className="text-muted">版本</dt>
                    <dd className="font-mono text-[12.5px] text-ink">
                      {health?.version ?? "demo"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2 text-[13px]">
                    <dt className="text-muted">运行模式</dt>
                    <dd className="text-ink">
                      {model.apiKey.trim()
                        ? "用户接入"
                        : isLive
                          ? health?.model_mode === "mock"
                            ? "离线演示"
                            : "部署者默认"
                          : "本地演示"}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>
        </div>
      </div>

      <PageFooter className={pagePadding} right="Super-Doctor" />
    </div>
  );
}
