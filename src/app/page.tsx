import { ScriptUpload } from "@/components/script-upload";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight">ScenePartner</h1>
        <p className="mt-2 text-muted-foreground">
          Your AI scene partner for rehearsing scripts
        </p>
      </div>
      <ScriptUpload />
    </main>
  );
}
