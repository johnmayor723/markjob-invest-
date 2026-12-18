import { useState } from "react";
import { ActivityIndicator, FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LABELS } from "@markjob/shared";
import { C, F } from "@/lib/theme";
import { Icon } from "./Icon";

export function Screen({ children, scroll = true, refreshing, onRefresh, bg = C.sand, pad = true, edges = ["top"] }: {
  children: React.ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void; bg?: string; pad?: boolean; edges?: ("top" | "bottom")[];
}) {
  const inner = pad ? { padding: 16, gap: 12, paddingBottom: 32 } : undefined;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={inner} keyboardShouldPersistTaps="handled" refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.green} /> : undefined}>
          {children}
        </ScrollView>
      ) : <View style={[{ flex: 1 }, inner]}>{children}</View>}
    </SafeAreaView>
  );
}

export const T = {
  h1: (p: { children: React.ReactNode; style?: TextStyle; light?: boolean }) => <Text accessibilityRole="header" style={[s.h1, p.light && { color: C.white }, p.style]}>{p.children}</Text>,
  h2: (p: { children: React.ReactNode; style?: TextStyle }) => <Text accessibilityRole="header" style={[s.h2, p.style]}>{p.children}</Text>,
  body: (p: { children: React.ReactNode; style?: TextStyle; numberOfLines?: number }) => <Text style={[s.body, p.style]} numberOfLines={p.numberOfLines}>{p.children}</Text>,
  label: (p: { children: React.ReactNode; style?: TextStyle; numberOfLines?: number }) => <Text style={[s.label, p.style]} numberOfLines={p.numberOfLines}>{p.children}</Text>,
  eyebrow: (p: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.eyebrow, p.style]}>{p.children}</Text>,
  strong: (p: { children: React.ReactNode; style?: TextStyle; numberOfLines?: number }) => <Text style={[s.strong, p.style]} numberOfLines={p.numberOfLines}>{p.children}</Text>,
  big: (p: { children: React.ReactNode; style?: TextStyle }) => <Text style={[s.big, p.style]}>{p.children}</Text>,
};

export function Header({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: React.ReactNode }) {
  return (
    <View style={[s.row, { paddingTop: 4, paddingBottom: 4 }]}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <T.eyebrow>{eyebrow}</T.eyebrow> : null}
        <T.h1>{title}</T.h1>
      </View>
      {right}
    </View>
  );
}

export function BackHeader({ title, light, right }: { title: string; light?: boolean; right?: React.ReactNode }) {
  return (
    <View style={[s.row, { paddingVertical: 4, marginLeft: -8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={s.iconBtn}>
        <Icon name="back" color={light ? C.white : C.forest} />
      </Pressable>
      <Text style={[s.backTitle, light && { color: C.white }]} numberOfLines={1}>{title}</Text>
      {right ?? <View style={{ width: 44 }} />}
    </View>
  );
}

export function Card({ children, style, dark, onPress, accessibilityLabel }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; dark?: boolean; onPress?: () => void; accessibilityLabel?: string }) {
  const st = [s.card, dark && { backgroundColor: C.forest, borderColor: C.forest }, style];
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [st, pressed && { opacity: 0.85 }]}>{children}</Pressable>
  ) : <View style={st}>{children}</View>;
}

type BtnKind = "primary" | "dark" | "outline" | "danger" | "ghostLight";
export function Button({ title, onPress, kind = "primary", loading, disabled, style, icon }: { title: string; onPress?: () => void; kind?: BtnKind; loading?: boolean; disabled?: boolean; style?: ViewStyle; icon?: React.ReactNode }) {
  const k = BTN[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || loading, busy: loading }} disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => [s.btn, k.box, (disabled || loading) && { opacity: 0.55 }, pressed && { opacity: 0.8 }, style]}>
      {loading ? <ActivityIndicator color={k.text.color} /> : <>{icon}<Text style={[s.btnText, k.text]}>{title}</Text></>}
    </Pressable>
  );
}
const BTN: Record<BtnKind, { box: ViewStyle; text: TextStyle }> = {
  primary: { box: { backgroundColor: C.teal }, text: { color: C.forest } },
  dark: { box: { backgroundColor: C.forest }, text: { color: C.white } },
  outline: { box: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.forest }, text: { color: C.forest } },
  danger: { box: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.red }, text: { color: C.red } },
  ghostLight: { box: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: C.white }, text: { color: C.white } },
};

const TONE: Record<string, [string, string]> = {
  ok: [C.mint, C.tealDark], warn: [C.amberBg, C.amber], info: [C.blueBg, C.blue], bad: [C.redBg, C.red], grey: [C.greyBg, C.grey], dark: [C.forest, C.white],
};
const STATUS_TONE: Record<string, keyof typeof TONE> = {
  APPROVED: "ok", SUCCESS: "ok", PAID: "ok", ACTIVE: "ok", AVAILABLE: "ok", ALLOCATED: "ok", OPEN: "ok", HIRED: "ok",
  PENDING: "warn", QUERIED: "warn", PENDING_DEPOSIT: "warn", AWAITING_CONFIRMATION: "warn", RESERVED: "warn", DUE: "warn", AWAITING_FULL_PAYMENT: "grey",
  PAYING: "info", SOLD: "info", AWAITING_MD: "info", HANDED_OVER: "dark",
  REJECTED: "bad", FAILED: "bad", SUSPENDED: "bad", REVERSED: "bad", OVERDUE: "bad",
  CANCELLED: "grey", VOID: "grey", WITHDRAWN: "grey", NOT_RELEASED: "grey", NONE: "grey", CLOSED: "grey",
};
export function Chip({ label, tone = "ok" }: { label: string; tone?: keyof typeof TONE }) {
  const [bg, fg] = TONE[tone];
  return <View style={[s.chip, { backgroundColor: bg }]}><Text style={[s.chipText, { color: fg }]}>{label}</Text></View>;
}
export function Status({ value, label }: { value: string; label?: string }) {
  return <Chip label={label ?? LABELS[value] ?? value.replace(/_/g, " ").toLowerCase()} tone={STATUS_TONE[value] ?? "grey"} />;
}

export function Field({ label, error, hint, style, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor="#8A938E" accessibilityLabel={label} style={[s.input, props.multiline && { minHeight: 84, textAlignVertical: "top" }, error ? { borderColor: C.red } : null, style]} {...props} />
      {hint && !error ? <T.label>{hint}</T.label> : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export interface Option { value: string; label: string; sub?: string; group?: string }
/** A field that opens a searchable list, for choosing a client, unit, plan and so on. */
export function Select({ label, value, options, onChange, placeholder = "Choose", error, searchable }: { label: string; value: string; options: Option[]; onChange: (v: string) => void; placeholder?: string; error?: string; searchable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const cur = options.find((o) => o.value === value);
  const list = q ? options.filter((o) => `${o.label} ${o.sub ?? ""} ${o.group ?? ""}`.toLowerCase().includes(q.toLowerCase())) : options;
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${cur?.label ?? placeholder}`} onPress={() => setOpen(true)} style={[s.input, s.row, error ? { borderColor: C.red } : null]}>
        <Text style={[s.body, !cur && { color: "#8A938E" }, { flex: 1 }]} numberOfLines={1}>{cur?.label ?? placeholder}</Text>
        <Icon name="chevron" size={18} color={C.muted} />
      </Pressable>
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.sand }}>
          <View style={[s.row, { padding: 12 }]}>
            <Text style={s.backTitle}>{label}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setOpen(false)} style={s.iconBtn}><Icon name="close" color={C.forest} /></Pressable>
          </View>
          {searchable || options.length > 12 ? <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><TextInput value={q} onChangeText={setQ} placeholder="Search" accessibilityLabel="Search" style={s.input} placeholderTextColor="#8A938E" /></View> : null}
          <FlatList data={list} keyExtractor={(o) => o.value} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
            ListEmptyComponent={<T.label style={{ padding: 16 }}>Nothing to choose from.</T.label>}
            renderItem={({ item, index }) => (
              <View>
                {item.group && item.group !== list[index - 1]?.group ? <T.eyebrow style={{ marginTop: 14, marginBottom: 4 }}>{item.group}</T.eyebrow> : null}
                <Pressable accessibilityRole="button" accessibilityState={{ selected: item.value === value }} onPress={() => { onChange(item.value); setOpen(false); setQ(""); }}
                  style={[s.option, item.value === value && { borderColor: C.forest, borderWidth: 2 }]}>
                  <Text style={s.strong}>{item.label}</Text>
                  {item.sub ? <T.label>{item.sub}</T.label> : null}
                </Pressable>
              </View>
            )} />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

export function Segmented<V extends string>({ options, value, onChange, label }: { options: [V, string][]; value: V; onChange: (v: V) => void; label?: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map(([v, l]) => (
        <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: v === value }} onPress={() => onChange(v)}
          style={[s.seg, v === value && { backgroundColor: C.forest, borderColor: C.forest }]}>
          <Text style={[s.segText, v === value && { color: C.white }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Progress({ pct, label }: { pct: number; label?: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label ?? `${pct}% paid`} accessibilityValue={{ min: 0, max: 100, now: pct }} style={s.track}>
      <View style={[s.fill, { width: `${Math.min(100, Math.max(0, pct))}%` }]} />
    </View>
  );
}

export function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={[s.card, { flex: 1, minWidth: "45%", padding: 12 }]}>
      <T.label>{label}</T.label>
      <Text style={s.kpi} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {sub ? <T.label numberOfLines={2}>{sub}</T.label> : null}
    </View>
  );
}
export const Grid = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{children}</View>;

export function ListRow({ title, sub, right, onPress, first }: { title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; first?: boolean }) {
  const inner = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T.strong numberOfLines={2}>{title}</T.strong>
        {sub ? <T.label numberOfLines={2}>{sub}</T.label> : null}
      </View>
      <View style={{ alignItems: "flex-end", gap: 4 }}>{right}</View>
      {onPress ? <Icon name="chevron" size={18} color={C.muted} /> : null}
    </>
  );
  const st = [s.row, { paddingVertical: 12, gap: 10 }, !first && { borderTopWidth: 1, borderTopColor: C.greyBg }];
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [st, pressed && { opacity: 0.7 }]}>{inner}</Pressable> : <View style={st}>{inner}</View>;
}
export const List = ({ children }: { children: React.ReactNode }) => <View style={[s.card, { paddingVertical: 2 }]}>{children}</View>;

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={[s.row, { marginTop: 6 }]}>
      <T.h2>{title}</T.h2>
      {action ? <Pressable accessibilityRole="link" hitSlop={10} onPress={onAction}><Text style={s.link}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function Loading() { return <View style={{ padding: 40, alignItems: "center" }}><ActivityIndicator color={C.green} size="large" /></View>; }
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View accessibilityRole="alert" style={[s.card, { backgroundColor: C.redBg, borderColor: "#F2C4B8", gap: 10 }]}>
      <Text style={[s.body, { color: C.red }]}>{message}</Text>
      {onRetry ? <Button title="Try again" kind="outline" onPress={onRetry} /> : null}
    </View>
  );
}
export function Empty({ text }: { text: string }) { return <T.label style={{ paddingVertical: 12 }}>{text}</T.label>; }
export function Notice({ text, tone = "ok" }: { text: string; tone?: "ok" | "warn" }) {
  return <View accessibilityRole="alert" style={[s.card, { backgroundColor: tone === "ok" ? C.mint : C.amberBg, borderColor: tone === "ok" ? C.mintLine : "#F0C98A" }]}><Text style={[s.body, { color: tone === "ok" ? C.tealDark : C.amber }]}>{text}</Text></View>;
}

export const s = StyleSheet.create({
  h1: { fontFamily: F.display, fontSize: 25, color: C.forest },
  h2: { fontFamily: F.displayBold, fontSize: 17, color: C.forest },
  body: { fontFamily: F.body, fontSize: 15, color: C.ink, lineHeight: 21 },
  label: { fontFamily: F.body, fontSize: 12.5, color: C.muted, lineHeight: 17 },
  eyebrow: { fontFamily: F.bold, fontSize: 12.5, color: C.green },
  strong: { fontFamily: F.bold, fontSize: 14.5, color: C.ink },
  big: { fontFamily: F.display, fontSize: 22, color: C.ink },
  kpi: { fontFamily: F.display, fontSize: 19, color: C.ink, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  card: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14 },
  btn: { minHeight: 50, borderRadius: 999, paddingHorizontal: 18, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  btnText: { fontFamily: F.bold, fontSize: 15 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" },
  chipText: { fontFamily: F.semi, fontSize: 12 },
  fieldLabel: { fontFamily: F.semi, fontSize: 13, color: C.ink },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.lineDark, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, backgroundColor: C.white, fontFamily: F.body, fontSize: 15, color: C.ink },
  error: { fontFamily: F.semi, fontSize: 13, color: C.red },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  backTitle: { flex: 1, fontFamily: F.displayBold, fontSize: 17, color: C.forest },
  option: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, marginTop: 8 },
  seg: { borderRadius: 999, borderWidth: 1, borderColor: C.lineDark, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: C.white, minHeight: 40, justifyContent: "center" },
  segText: { fontFamily: F.semi, fontSize: 13.5, color: C.ink },
  track: { height: 8, borderRadius: 4, backgroundColor: C.greyBg, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: C.teal },
  link: { fontFamily: F.semi, fontSize: 14, color: C.green, textDecorationLine: "underline" },
});
