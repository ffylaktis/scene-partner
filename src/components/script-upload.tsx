"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { saveScript, saveToLibrary } from "@/lib/script-store";
import { Upload, FileText, Loader2 } from "lucide-react";

export function ScriptUpload() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(scriptText: string) {
    if (!scriptText.trim()) {
      setError("Please enter or upload a script.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/parse-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: scriptText }),
      });

      const parsed = await res.json();

      if (!res.ok) {
        throw new Error(parsed.error || "Failed to parse script");
      }
      saveScript(parsed);
      saveToLibrary(parsed);
      router.push("/review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to parse the script. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const content = await file.text();
    await handleSubmit(content);
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="text-xl">Load Your Script</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="paste">
          <TabsList className="mb-4">
            <TabsTrigger value="paste">
              <FileText className="mr-2 h-4 w-4" />
              Paste
            </TabsTrigger>
            <TabsTrigger value="upload">
              <Upload className="mr-2 h-4 w-4" />
              Upload
            </TabsTrigger>
          </TabsList>

          <TabsContent value="paste" className="space-y-4">
            <Textarea
              placeholder={`Paste your script here...\n\nExample:\nROMEO: But soft, what light through yonder window breaks?\nJULIET: O Romeo, Romeo, wherefore art thou Romeo?`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={12}
              className="font-mono text-sm"
            />
            <Button
              onClick={() => handleSubmit(text)}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Parsing Script...
                </>
              ) : (
                "Parse Script"
              )}
            </Button>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12">
              <Upload className="mb-4 h-10 w-10 text-muted-foreground" />
              <p className="mb-2 text-sm text-muted-foreground">
                Upload a .txt file
              </p>
              <input
                type="file"
                accept=".txt"
                onChange={handleFileUpload}
                disabled={loading}
                className="text-sm"
              />
            </div>
            {loading && (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Parsing Script...
              </div>
            )}
          </TabsContent>
        </Tabs>

        {error && (
          <p className="mt-4 text-sm text-destructive">{error}</p>
        )}
      </CardContent>
    </Card>
  );
}
