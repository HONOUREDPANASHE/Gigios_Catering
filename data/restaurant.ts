/**
 * Facts printed on the supplied Catering & Events menu.
 * Do not add hours, fees, or policies that are not in this file.
 * The website and the assistant both import it.
 */
export const restaurant = {
  name: "Gigio's Pizza",
  possessive: "Gigio’s",
  address: "1001 Davis St, Evanston, IL 60201",
  addressPrinted: "1001 DAVIS ST EVANSTON, IL 60201",
  phoneDisplay: "847.328.0990",
  phoneTel: "+18473280990",
  email: "gigioscatering@pescarahospitality.com",
  emailPrinted: "GIGIOSCATERING@PESCARAHOSPITALITY.COM",
  website: "https://www.gigiospizzaevanston.com/",
  websitePrinted: "WWW.GIGIOSPIZZAEVANSTON.COM",
  sameDay: "We will do our best to accommodate same day catering orders.",
  delivery:
    "Delivery available within Evanston, Wilmette, Skokie & Rogers Park.",
  deliveryFees: "Additional fees apply outside of our delivery radius.",
  sourceNote:
    "Transcribed from the supplied Gigio’s Catering & Events menu. Hours of operation are not on that menu.",
} as const;

export const deliveryPlaces = [
  "Evanston",
  "Wilmette",
  "Skokie",
  "Rogers Park",
] as const;
