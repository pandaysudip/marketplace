import type { AppConfig } from '@app/shared/types';
export const config: AppConfig = {
  "site": "books",
  "name": "Kitab Bajar",
  "accent": "#1F5C4A",
  "bg": "#FBF7F0",
  "text": "#1B2A24",
  "placeholder": "Title, author or ISBN",
  "fields": [
    {
      "key": "author",
      "label": "Author",
      "type": "text"
    },
    {
      "key": "isbn",
      "label": "ISBN (optional)",
      "type": "text"
    },
    {
      "key": "condition",
      "label": "Condition",
      "type": "select",
      "options": [
        "New",
        "Like new",
        "Good",
        "Acceptable"
      ]
    },
    {
      "key": "edition",
      "label": "Edition / year",
      "type": "text"
    }
  ]
};
