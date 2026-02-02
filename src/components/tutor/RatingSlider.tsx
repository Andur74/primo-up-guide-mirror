import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Star } from "lucide-react";

interface RatingSliderProps {
  label: string;
  description?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

const RatingSlider = ({ 
  label, 
  description, 
  value, 
  onChange, 
  min = 1, 
  max = 5 
}: RatingSliderProps) => {
  const ratingLabels: Record<number, string> = {
    1: 'Insufficiente',
    2: 'Scarso',
    3: 'Sufficiente',
    4: 'Buono',
    5: 'Eccellente',
  };

  return (
    <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-sm font-medium">{label}</Label>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {Array.from({ length: max }, (_, i) => i + 1).map((star) => (
            <Star
              key={star}
              className={`w-4 h-4 transition-colors cursor-pointer ${
                star <= value
                  ? 'text-primary fill-primary'
                  : 'text-muted-foreground/30'
              }`}
              onClick={() => onChange(star)}
            />
          ))}
        </div>
      </div>
      
      <Slider
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        min={min}
        max={max}
        step={1}
        className="w-full"
      />
      
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{min}</span>
        <span className="font-medium text-foreground">
          {value > 0 ? ratingLabels[value] : 'Non valutato'}
        </span>
        <span>{max}</span>
      </div>
    </div>
  );
};

export default RatingSlider;
