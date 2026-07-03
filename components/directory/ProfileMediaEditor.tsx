"use client";

import { useRef, useState } from "react";
import { Link2, Upload, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { XperienceButton } from "@/components/ui/xperience-button";
import { updatePersonMedia } from "@/lib/directory/actions";

// Lets an editor set a person's profile photo (uploaded, resized server-side to
// a stored data URL) and their LinkedIn profile link. Shows a live preview.
export function ProfileMediaEditor({
  personId,
  name,
  currentPhotoUrl,
  currentLinkedinUrl,
}: {
  personId: string;
  name: string;
  currentPhotoUrl: string | null;
  currentLinkedinUrl: string | null;
}) {
  const [preview, setPreview] = useState<string | null>(currentPhotoUrl);
  const [removed, setRemoved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setRemoved(false);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
  }

  function clearPhoto() {
    setPreview(null);
    setRemoved(true);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <form action={updatePersonMedia.bind(null, personId)} className="flex flex-col gap-4">
      <input ref={fileRef} type="file" name="photo" accept="image/*" onChange={onFile} className="sr-only" />
      <input type="hidden" name="removePhoto" value={removed ? "1" : "0"} />

      <div className="flex items-center gap-4">
        <span className="bg-muted ring-border relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-1">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview / stored data URL
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-muted-foreground flex h-full w-full items-center justify-center text-lg font-semibold">
              {name.slice(0, 1)}
            </span>
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <XperienceButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileRef.current?.click()}
            trailingIcon={<Upload className="h-3.5 w-3.5" />}
          >
            {preview ? "Change photo" : "Upload photo"}
          </XperienceButton>
          {preview && (
            <XperienceButton type="button" variant="ghost" size="sm" onClick={clearPhoto}>
              <X className="h-3.5 w-3.5" /> Remove
            </XperienceButton>
          )}
        </div>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor="linkedinUrl" className="text-muted-foreground text-xs font-medium">
          LinkedIn profile
        </label>
        <div className="relative">
          <Link2 className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" aria-hidden />
          <Input
            id="linkedinUrl"
            name="linkedinUrl"
            type="url"
            inputMode="url"
            defaultValue={currentLinkedinUrl ?? ""}
            placeholder="linkedin.com/in/username"
            className="pl-9"
          />
        </div>
      </div>

      <XperienceButton type="submit" variant="primary" size="sm" className="self-start">
        Save
      </XperienceButton>
    </form>
  );
}
