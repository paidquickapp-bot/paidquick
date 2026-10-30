import { permanentRedirect } from 'next/navigation';

// /estimate-template has no page of its own; send visitors to the template directory.
export default function EstimateTemplateIndexRedirect() {
  permanentRedirect('/estimate-templates');
}
