"use client";

import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import { galleryItems } from "./galleryItems";
import { PhotoPlaceholder } from "./PhotoPlaceholder";

const lastIndex = galleryItems.length - 1;

export function GalleryGrid() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const current = openIndex === null ? null : galleryItems[openIndex];

  const step = (delta: number) =>
    setOpenIndex((i) =>
      i === null
        ? i
        : i + delta < 0
          ? lastIndex
          : i + delta > lastIndex
            ? 0
            : i + delta,
    );

  return (
    <>
      <ul className="columns-2 gap-3 md:columns-3 lg:columns-4">
        {galleryItems.map((item, i) => (
          <li
            key={item.caption}
            data-animate="gallery-item"
            className="mb-3 break-inside-avoid"
          >
            <button
              type="button"
              aria-label={`Open photo: ${item.caption}`}
              onClick={() => setOpenIndex(i)}
              className="group block w-full cursor-zoom-in overflow-hidden rounded-lg"
            >
              <PhotoPlaceholder
                alt={item.caption}
                ratio={item.ratio}
                label={item.caption}
                className="grayscale motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={openIndex !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setOpenIndex(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="duration-200 sm:max-w-2xl"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") step(-1);
            if (event.key === "ArrowRight") step(1);
          }}
        >
          {current ? (
            <>
              <DialogTitle className="pr-12 text-2xl">
                {current.caption}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Photo {(openIndex ?? 0) + 1} of {galleryItems.length}. Use the
                arrow keys to see the next photo.
              </DialogDescription>
              <PhotoPlaceholder
                alt={`${current.caption} (placeholder photo)`}
                ratio="4 / 3"
                className="grayscale"
              />
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  className="h-11 border-input px-4"
                  onClick={() => step(-1)}
                >
                  <ChevronLeftIcon aria-hidden className="size-4" />
                  Previous
                </Button>
                <p className="text-muted-foreground tabular-nums">
                  {(openIndex ?? 0) + 1} of {galleryItems.length}
                </p>
                <Button
                  variant="outline"
                  className="h-11 border-input px-4"
                  onClick={() => step(1)}
                >
                  Next
                  <ChevronRightIcon aria-hidden className="size-4" />
                </Button>
              </div>
              <DialogClose
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 size-11"
                    aria-label="Close photo"
                  />
                }
              >
                <XIcon aria-hidden className="size-5" />
              </DialogClose>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
