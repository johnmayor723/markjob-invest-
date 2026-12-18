import { useState } from "react";
import { BackHeader, Button, ErrorBox, Field, Notice, Screen, Segmented, T } from "@/components/ui";
import { FilePick } from "@/components/FilePick";
import { api, appendFile, type PickedFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useForm } from "@/lib/form";
import { C } from "@/lib/theme";

const TYPES: ["NIN" | "INTERNATIONAL_PASSPORT" | "DRIVERS_LICENCE" | "VOTERS_CARD", string][] = [["NIN", "NIN"], ["INTERNATIONAL_PASSPORT", "Passport"], ["DRIVERS_LICENCE", "Driver's licence"], ["VOTERS_CARD", "Voter's card"]];

export default function Kyc() {
  const { user, reload } = useAuth();
  const [type, setType] = useState<(typeof TYPES)[number][0]>("NIN");
  const [id, setId] = useState<PickedFile | null>(null);
  const [selfie, setSelfie] = useState<PickedFile | null>(null);
  const [sent, setSent] = useState(false);
  const f = useForm({ idNumber: "" });
  const status = user?.kycStatus;
  return (
    <Screen>
      <BackHeader title="Identity check" />
      {status === "APPROVED" ? <Notice text="Your ID is approved. Thank you." /> : status === "PENDING" || sent ? <Notice text="Your ID has been sent. Our compliance team will check it, usually within one working day." /> : (
        <>
          <T.body style={{ color: C.muted }}>We confirm who owns each property before we issue documents. Your ID is only seen by Markjob's compliance team.</T.body>
          {status === "REJECTED" ? <Notice tone="warn" text="Your last upload couldn't be accepted. Please send a clear photo of a valid ID." /> : null}
          <Segmented label="ID type" value={type} onChange={setType} options={TYPES} />
          <Field label="ID number" value={f.values.idNumber} onChangeText={f.set("idNumber")} autoCapitalize="characters" error={f.errors.idNumber} />
          <FilePick label="Photo or scan of your ID" value={id} onChange={setId} error={f.errors.idFile} />
          <FilePick label="Selfie holding the ID (optional)" value={selfie} onChange={setSelfie} pdf={false} />
          {f.error ? <ErrorBox message={f.error} /> : null}
          <Button title="Send for checking" loading={f.busy} disabled={!id || !f.values.idNumber} onPress={() => f.submit(async (v) => {
            const fd = new FormData();
            fd.append("idType", type); fd.append("idNumber", v.idNumber.trim());
            await appendFile(fd, "idFile", id!);
            if (selfie) await appendFile(fd, "selfieFile", selfie);
            await api("/v1/me/kyc", { form: fd });
            await reload(); setSent(true);
          })} />
        </>
      )}
    </Screen>
  );
}
