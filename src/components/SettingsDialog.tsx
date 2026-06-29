import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tavilyKey: string;
  openaiKey: string;
  hiveKey: string;
  onSave: (t: string, o: string, h: string) => void;
  onClear: () => void;
}

export function SettingsDialog({
  open,
  onOpenChange,
  tavilyKey,
  openaiKey,
  hiveKey,
  onSave,
  onClear,
}: Props) {
  const [t, setT] = useState(tavilyKey);
  const [o, setO] = useState(openaiKey);
  const [h, setH] = useState(hiveKey);

  useEffect(() => {
    setT(tavilyKey);
    setO(openaiKey);
    setH(hiveKey);
  }, [tavilyKey, openaiKey, hiveKey, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">API Keys</DialogTitle>
          <DialogDescription>
            Optional — the deployment may already provide keys on the server. Anything you enter
            here is stored only in your browser's local storage and used instead of the server's
            keys. Requests are proxied through the app's server, so keys are never exposed to other
            sites. Don't use shared computers.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="tavily">Tavily API key</Label>
            <Input
              id="tavily"
              type="password"
              placeholder="tvly-..."
              value={t}
              onChange={(e) => setT(e.target.value)}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              Get one at{" "}
              <a href="https://tavily.com" target="_blank" rel="noreferrer" className="underline">
                tavily.com
              </a>
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="openai">
              OpenAI API key{" "}
              <span className="text-muted-foreground font-normal">(uses gpt-5.5)</span>
            </Label>
            <Input
              id="openai"
              type="password"
              placeholder="sk-..."
              value={o}
              onChange={(e) => setO(e.target.value)}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              Get one at{" "}
              <a
                href="https://platform.openai.com/api-keys"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                platform.openai.com
              </a>
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hive">
              Hive API key{" "}
              <span className="text-muted-foreground font-normal">(for AI image detection)</span>
            </Label>
            <Input
              id="hive"
              type="password"
              placeholder="Hive project key"
              value={h}
              onChange={(e) => setH(e.target.value)}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              Used by the "AI or Original?" button. Create a project with the{" "}
              <em>AI-Generated Image Detection</em> model at{" "}
              <a href="https://thehive.ai" target="_blank" rel="noreferrer" className="underline">
                thehive.ai
              </a>
            </p>
          </div>
        </div>
        <DialogFooter className="flex-row justify-between sm:justify-between gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              onClear();
              toast.success("Keys cleared");
            }}
          >
            Clear
          </Button>
          <Button
            onClick={() => {
              onSave(t.trim(), o.trim(), h.trim());
              toast.success("Saved");
              onOpenChange(false);
            }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
