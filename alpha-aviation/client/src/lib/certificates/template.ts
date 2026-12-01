import { siteConfig } from "@/lib/site-config";
import type { CertificateType, DeliveryMode, Signatory } from "./types";

/**
 * Certificate template content. Everything printed on the certificate that is
 * not specific to the recipient lives here, so wording, partners or the
 * accreditation list can be updated in one place.
 *
 * Signatories are snapshotted by the server at issue time; DEFAULT_SIGNATORIES
 * here only drives the preview before a certificate exists and must mirror
 * server/utils/certificateService.js.
 */

export const DEFAULT_SIGNATORIES: Signatory[] = [
  { name: "Dr. Evelyn Uche", title: "Founder & Group CEO", organisation: "Alpha Step Links Group" },
  { name: "Zainab Olawale", title: "Director of Studies", organisation: "Alpha Step Links Aviation School" },
];

export const CERTIFICATE_TEMPLATE = {
  institution: {
    name: "Alpha Step Links Aviation School",
    memberLine: "A Member of Alpha Step Links Group",
    website: siteConfig.domain,
    euPic: "860971322",
  },
  /**
   * Each body's official logo, served from client/public. Use the artwork each
   * organisation supplied with the accreditation (PNG with transparency, SVG or
   * WebP; at least 400px on the long side). Until a file exists at its path the
   * certificate prints the body's initials instead, so a missing logo never breaks issuing.
   */
  accreditations: {
    heading: "Accreditations & Partners",
    items: [
      { mark: "NCAA", logo: "/images/accreditations/ncaa.png", caption: ["Nigerian Civil", "Aviation Authority"] },
      { mark: "IATA", logo: "/images/accreditations/iata.png", caption: ["International Air", "Transport Association"] },
      { mark: "SDC", logo: "/images/accreditations/sdc.png", caption: ["Skill Development", "Council Canada"] },
      { mark: "ACTE", logo: "/images/accreditations/acte.png", caption: ["Association for Career &", "Technical Education (USA)"] },
      { mark: "CPD", logo: "/images/accreditations/cpd.png", caption: ["The CPD Certification", "Service (UK)"] },
    ],
  },
} as const;

export const TYPE_COPY: Record<
  CertificateType,
  { label: string; subtitle: string; lead: string; body: string }
> = {
  completion: {
    label: "Certificate of Completion",
    subtitle: "of Completion",
    lead: "Has successfully completed a comprehensive training on",
    body: "Through practical learning and assessment, the participant has demonstrated the required knowledge, skills and competence in the above areas.",
  },
  achievement: {
    label: "Certificate of Achievement",
    subtitle: "of Achievement",
    lead: "Has demonstrated outstanding achievement in",
    body: "In recognition of exceptional performance, dedication and mastery of the competencies assessed in the above areas.",
  },
  participation: {
    label: "Certificate of Participation",
    subtitle: "of Participation",
    lead: "Has actively participated in",
    body: "In recognition of committed participation and engagement throughout the programme activities in the above areas.",
  },
};

export const DELIVERY_LABELS: Record<DeliveryMode, string> = {
  online: "Online/Virtual",
  in_person: "In-Person",
  hybrid: "Hybrid",
};

export const CERTIFICATE_TYPES: CertificateType[] = ["completion", "achievement", "participation"];
export const DELIVERY_MODES: DeliveryMode[] = ["online", "in_person", "hybrid"];

/** Brand palette used inside the artwork (kept literal: the SVG is exported standalone). */
export const CERT_COLORS = {
  navy: "#0B2580",
  night: "#051D6A",
  ink: "#172B49",
  muted: "#53647C",
  blue: "#0B43D6",
  sky: "#DCE8FF",
  paper: "#FFFEFA",
  panel: "#F4F7FC",
  line: "#DCE2EB",
  gold: "#AA8546",
  goldLight: "#E3CB8F",
  goldDeep: "#7E5F2C",
  revoked: "#B42318",
};

/** Mirrors server-side limits so the form can warn before submitting. */
export const CERTIFICATE_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  programmesMax: 8,
  programmeMax: 120,
  programmesTotalMax: 360,
  reasonMin: 5,
  reasonMax: 500,
  bulkMax: 250,
  earliestCompletion: "2015-01-01",
};
