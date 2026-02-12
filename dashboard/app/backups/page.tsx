// /mnt/storage/lifeos/dashboard/app/backups/page.tsx
import Shell from "../components/Shell";
import BackupsClient from "./BackupsClient";

export default function BackupsPage() {
  return (
    <Shell title="Backups" subtitle="Create OS-only or full backups to /mnt/storage/backup" status="OK" statusTone="ok">
      <BackupsClient />
    </Shell>
  );
}

