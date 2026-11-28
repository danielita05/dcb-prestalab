import { CATEGORIES } from "../labels";

export default function CategoryIcon({ category, size = 22 }) {
  const meta = CATEGORIES[category] || CATEGORIES.OTRO;
  const Icon = meta.icon;
  return (
    <div className={"cat-icon tone-" + meta.tone} title={meta.label}>
      <Icon size={size} />
    </div>
  );
}
