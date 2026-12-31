import type { Metadata } from "next";
import RegistrationForm from "./RegistrationForm";

export const metadata: Metadata = {
  title: "Enrol | Gnosis Fundamental Music Academy",
  description: "Tell us what you want to play. We'll find you an instructor and a time, and contact you within 24 hours.",
};

export default function RegistrationPage() {
  return <RegistrationForm />;
}
