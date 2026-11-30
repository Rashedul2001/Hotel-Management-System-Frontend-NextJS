"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";

import { getGalleryImages, type GalleryImageItem } from "@/lib/gallery-api";

export function ExperiencesSection() {
  const [items, setItems] = useState<GalleryImageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadExperiences() {
      try {
        setLoading(true);
        const images = await getGalleryImages();

        if (Array.isArray(images) && images.length > 0 && isMounted) {
          // Categorize images: dining, wellness, exterior / poolside
          const diningImages = images.filter(
            (img) => img.category.toLowerCase() === "dining"
          );

          const wellnessImages = images.filter(
            (img) => img.category.toLowerCase() === "wellness"
          );

          const exteriorImages = images.filter((img) => {
            const cat = img.category.toLowerCase();
            const text = `${img.title} ${img.description}`.toLowerCase();
            return (
              cat === "exterior" ||
              cat === "experiences" ||
              text.includes("pool") ||
              text.includes("exterior")
            );
          });

          // Helper to randomly pick an image from an array excluding already selected IDs
          const pickRandom = (
            pool: GalleryImageItem[],
            excludeIds: Set<number>
          ): GalleryImageItem | null => {
            const available = pool.filter((img) => !excludeIds.has(img.id));
            if (available.length > 0) {
              return available[Math.floor(Math.random() * available.length)];
            }
            const fallbackPool = images.filter((img) => !excludeIds.has(img.id));
            if (fallbackPool.length > 0) {
              return fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
            }
            return pool[Math.floor(Math.random() * pool.length)] || null;
          };

          const selected: GalleryImageItem[] = [];
          const usedIds = new Set<number>();

          // 1. Pick dining
          const diningPick = pickRandom(
            diningImages.length > 0 ? diningImages : images,
            usedIds
          );
          if (diningPick) {
            selected.push(diningPick);
            usedIds.add(diningPick.id);
          }

          // 2. Pick wellness
          const wellnessPick = pickRandom(
            wellnessImages.length > 0 ? wellnessImages : images,
            usedIds
          );
          if (wellnessPick) {
            selected.push(wellnessPick);
            usedIds.add(wellnessPick.id);
          }

          // 3. Pick exterior (poolside / architecture)
          const exteriorPick = pickRandom(
            exteriorImages.length > 0 ? exteriorImages : images,
            usedIds
          );
          if (exteriorPick) {
            selected.push(exteriorPick);
            usedIds.add(exteriorPick.id);
          }

          // In case any pool had zero items, ensure we have 3 unique cards
          while (selected.length < 3 && images.length > selected.length) {
            const extra = pickRandom(images, usedIds);
            if (extra) {
              selected.push(extra);
              usedIds.add(extra.id);
            } else {
              break;
            }
          }

          setItems(selected);
        }
      } catch (err) {
        console.warn("[ExperiencesSection] Could not load gallery pictures:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadExperiences();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="bg-muted/40 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-[0.18em] text-primary uppercase">
              More than a room
            </p>

            <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              Make your stay
              <span className="italic"> memorable.</span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            From sunrise breakfasts to quiet evenings by the water, discover
            experiences designed to make ordinary days feel extraordinary.
          </p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {loading ? (
            [1, 2, 3].map((n) => (
              <div
                key={n}
                className="relative aspect-[0.82] overflow-hidden rounded-[2rem] bg-muted/60 animate-pulse"
              />
            ))
          ) : (
            items.map((experience, index) => {
              const imgSrc = experience.imageUrl || experience.src;
              const linkUrl = `/gallery?category=${encodeURIComponent(
                experience.category
              )}&image=${experience.id}`;

              return (
                <motion.article
                  key={`${experience.id}-${index}`}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="group relative aspect-[0.82] overflow-hidden rounded-[2rem]"
                >
                  <Link href={linkUrl} className="relative block h-full w-full">
                    <Image
                      src={imgSrc}
                      alt={experience.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition duration-700 group-hover:scale-105"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                      <div className="flex items-end justify-between gap-5">
                        <div>
                          <span className="mb-2 inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
                            {experience.category}
                          </span>

                          <h3 className="font-serif text-2xl">
                            {experience.title}
                          </h3>

                          <p className="mt-2 text-sm leading-6 text-white/75 line-clamp-2">
                            {experience.description ||
                              `Discover ${experience.title} at Velora Hotels & Suites.`}
                          </p>
                        </div>

                        <span
                          aria-label={`Explore ${experience.title}`}
                          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur transition-colors group-hover:bg-white group-hover:text-black"
                        >
                          <ArrowUpRight className="size-5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
