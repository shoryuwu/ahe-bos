// Program types
export interface Program {
  id: string;
  title: string;
  level: string;
  description: string;
  targets: string[];
  duration: string;
  ageRange: string;
  icon: string;
  color: string;
  bgColor: string;
}

// Testimonial types
export interface Testimonial {
  id: string;
  parentName: string;
  childName: string;
  childAge: string;
  review: string;
  rating: number;
  avatar: string;
  program: string;
}

// FAQ types
export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

// Stat types
export interface Stat {
  label: string;
  value: string;
  icon: string;
  description: string;
}

// Method step types
export interface MethodStep {
  step: number;
  title: string;
  description: string;
  icon: string;
  color: string;
}
