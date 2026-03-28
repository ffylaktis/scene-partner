import { ScriptUpload } from "@/components/script-upload";
import { SavedScripts } from "@/components/saved-scripts";
import { EmailPrompt } from "@/components/email-prompt";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">ScenePartner</h1>
        <p className="mt-2 text-muted-foreground">
          Your AI scene partner for rehearsing scripts
        </p>
      </div>
      <EmailPrompt />
      <SavedScripts />
      <ScriptUpload />
    </main>
  );
}
