"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { ProductGalleryImage } from "@/data/products";

type ProductGalleryProps = {
  brand: string;
  name: string;
  tag: string;
  images: ProductGalleryImage[];
};

export function ProductGallery({ brand, name, tag, images }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex];
  const aspectRatio = images[0].width / images[0].height;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);

  function inspectPhoto(event: PointerEvent<HTMLButtonElement>) {
    const lens = lensRef.current;
    if (!lens || event.pointerType !== "mouse") return;

    const photo = event.currentTarget.getBoundingClientRect();
    const lensRadius = lens.offsetWidth / 2;
    const scale = Math.min(photo.width / activeImage.width, photo.height / activeImage.height);
    const imageWidth = activeImage.width * scale;
    const imageHeight = activeImage.height * scale;
    const x = event.clientX - photo.left;
    const y = event.clientY - photo.top;
    const imageX = x - (photo.width - imageWidth) / 2;
    const imageY = y - (photo.height - imageHeight) / 2;
    if (imageX < 0 || imageY < 0 || imageX > imageWidth || imageY > imageHeight) {
      hideLens();
      return;
    }
    const magnification = 2;

    lens.style.transform = `translate(${x - lensRadius}px, ${y - lensRadius}px)`;
    lens.style.backgroundSize = `${imageWidth * magnification}px ${imageHeight * magnification}px`;
    lens.style.backgroundPosition = `${lensRadius - imageX * magnification}px ${lensRadius - imageY * magnification}px`;
    lens.dataset.visible = "true";
  }

  function hideLens() {
    lensRef.current?.removeAttribute("data-visible");
  }

  function stepImage(direction: number) {
    hideLens();
    setActiveIndex((index) => (index + direction + images.length) % images.length);
  }

  return (
    <div className="product-detail-gallery">
      <div
        className="product-detail-image-wrap"
        style={{ "--gallery-aspect-ratio": aspectRatio } as CSSProperties}
      >
        <button
          className="product-detail-image-button"
          type="button"
          aria-label={`Ampliar foto de ${brand} ${name}`}
          aria-haspopup="dialog"
          onPointerMove={inspectPhoto}
          onPointerLeave={hideLens}
          onClick={() => {
            hideLens();
            dialogRef.current?.showModal();
          }}
        >
          {images.map((photo, index) => {
            const distance = Math.abs(activeIndex - index);
            if (distance > 1 && distance < images.length - 1) return null;

            return (
              <Image
                key={photo.src}
                className="product-detail-image"
                data-active={index === activeIndex}
                src={photo.src}
                alt={index === activeIndex ? `Foto ${index + 1} de ${brand} ${name}` : ""}
                aria-hidden={index !== activeIndex}
                width={photo.width}
                height={photo.height}
                loading={index === activeIndex ? "eager" : "lazy"}
                fetchPriority={index === activeIndex ? "high" : "low"}
                sizes="(max-width: 800px) 100vw, 55vw"
              />
            );
          })}
          <span
            ref={lensRef}
            className="gallery-inspection-lens"
            style={{ backgroundImage: `url("${activeImage.src}")` }}
            aria-hidden="true"
          />
          <span className="gallery-zoom-icon" aria-hidden="true">
            <span className="magnifier" />
          </span>
        </button>
        {images.length > 1 && (
          <>
            <button className="gallery-photo-arrow gallery-photo-prev" type="button" aria-label="Foto anterior" onClick={() => stepImage(-1)}>
              <span aria-hidden="true">‹</span>
            </button>
            <button className="gallery-photo-arrow gallery-photo-next" type="button" aria-label="Próxima foto" onClick={() => stepImage(1)}>
              <span aria-hidden="true">›</span>
            </button>
          </>
        )}
        <span className="product-tag">{tag}</span>
      </div>

      <dialog
        className="gallery-dialog"
        ref={dialogRef}
        aria-label={`Fotos ampliadas de ${brand} ${name}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") stepImage(-1);
          if (event.key === "ArrowRight") stepImage(1);
        }}
      >
        <div className="gallery-dialog-content">
          <button className="gallery-close" type="button" aria-label="Fechar foto ampliada" onClick={() => dialogRef.current?.close()}>×</button>
          <Image
            className="gallery-expanded-image"
            unoptimized
            src={activeImage.src}
            alt={`Foto ${activeIndex + 1} de ${brand} ${name}`}
            width={activeImage.width}
            height={activeImage.height}
            sizes="92vw"
          />
          {images.length > 1 && (
            <div className="gallery-controls">
              <button type="button" aria-label="Foto anterior" onClick={() => stepImage(-1)}>←</button>
              <span aria-live="polite">{activeIndex + 1} / {images.length}</span>
              <button type="button" aria-label="Próxima foto" onClick={() => stepImage(1)}>→</button>
            </div>
          )}
        </div>
      </dialog>

      {images.length > 1 && (
        <div
          className="product-detail-thumbnails"
          role="group"
          aria-label={`Fotos de ${brand} ${name}`}
        >
          {images.map((image, index) => (
            <button
              className="product-detail-thumbnail"
              type="button"
              key={image.src}
              aria-label={`Mostrar foto ${index + 1} de ${images.length}`}
              aria-pressed={activeIndex === index}
              onClick={() => setActiveIndex(index)}
            >
              <Image
                className="product-detail-thumbnail-image"
                src={image.thumbnailSrc ?? image.src}
                alt=""
                width={image.width}
                height={image.height}
                sizes="72px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
