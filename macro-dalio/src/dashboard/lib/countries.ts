const getFlagEmoji = (countryCode: string) =>
  countryCode
    .toUpperCase()
    .replace(/./g, char =>
      String.fromCodePoint(127397 + char.charCodeAt(0))
    );

export const countries = [
  "ar","bo","br","cl","co","ec","mx","pe","py","uy",
  "gt","hn","sv","ni","cr","pa"
].map(code => ({
  code,
  name: {
    ar: "Argentina",
    bo: "Bolivia",
    br: "Brasil",
    cl: "Chile",
    co: "Colombia",
    ec: "Ecuador",
    mx: "México",
    pe: "Perú",
    py: "Paraguay",
    uy: "Uruguay",
    gt: "Guatemala",
    hn: "Honduras",
    sv: "El Salvador",
    ni: "Nicaragua",
    cr: "Costa Rica",
    pa: "Panamá",
  }[code],
  flag: getFlagEmoji(code),
}));
