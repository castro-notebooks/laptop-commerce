import test from "node:test";
import assert from "node:assert/strict";
import { metaPhotos, metaPhotoSource } from "../src/lib/meta-photos.ts";

const site = new URL("https://loja.example/");
const cover = "data:image/jpeg;base64,YQ==";
const second = "data:image/webp;base64,Yg==";
const product = {
  image: cover,
  gallery: [cover, second, second, "/foto 3.jpg"].map((src) => ({ src })),
};

test("a capa e as fotos do painel são recuperáveis sem repetir ou expor base64 no TSV", () => {
  const links = metaPhotos(product, "produto", site);
  const urls = [links.cover, ...links.additional.split(",")].map(
    (link) => new URL(link),
  );
  assert.equal(urls.length, 3);
  assert.equal(urls[0].pathname, "/imagens-catalogo/produto");
  assert.equal(urls[0].searchParams.has("foto"), false);
  assert.equal(urls[1].searchParams.get("foto"), "2");
  assert.notEqual(urls[0].searchParams.get("v"), urls[1].searchParams.get("v"));
  assert.deepEqual(
    urls
      .slice(0, 2)
      .map((url) => metaPhotoSource(product, url.searchParams.get("foto"))),
    [cover, second],
  );
  assert.equal(urls[2].href, "https://loja.example/foto%203.jpg");
  for (const index of ["0", "-1", "1.5", "99", ""])
    assert.equal(metaPhotoSource(product, index), undefined);
});

test("produto com capa única deixa as imagens adicionais vazias", () => {
  assert.deepEqual(
    metaPhotos(
      { image: "/foto.jpg", gallery: [{ src: "/foto.jpg" }] },
      "produto",
      site,
    ),
    { cover: "https://loja.example/foto.jpg", additional: "" },
  );
});
