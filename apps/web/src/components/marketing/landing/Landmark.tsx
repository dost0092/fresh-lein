const ART = {
  // Eiffel Tower
  europe: "M31 13h2l.6 11 1.9 14h1.8v3h-1.2c1.7 10 5.4 19.5 11.4 29H50v3H38.5c-.6-6-3-9.5-6.500-9.500S26.100 67 25.500 73H14v-3h2.500c6-9.500 9.700-19 11.400-29h-1.200v-3h1.800l1.900-14zM29.800 45l-1.900 9h8.200l-1.900-9z",
  // Empire State Building
  usa: "M31.300 9h1.400v10H35v5h3v6h3v18h4v13h4v12H15V61h4V48h4V30h3v-6h3v-5h2.300z",
  // Burj Khalifa
  dubai: "M31.500 5h1l.7 17H34.500v12H36.500v12H38.500v13H41v14H23V64h2.500V51h2V39h2V27h1.300z",
} as const;

/** One landmark as a plain silhouette in the text colour, for the founder's client regions. Decorative. */
export function Landmark({ id }: { id: keyof typeof ART }) {
  return <svg viewBox="12 5 40 68" aria-hidden="true" focusable="false"><path fill="currentColor" fillRule="evenodd" d={ART[id]} /></svg>;
}
