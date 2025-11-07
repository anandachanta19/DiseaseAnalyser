import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { EntityHighlight } from "./EntityHighlight";
import { Loader2, FileText, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Entity {
  entity: string;
  label: string;
}

const EXAMPLE_TEXT = `The patient has a history of diabetes mellitus and was recently diagnosed with lung cancer. Previous medical records indicate hypertension and chronic kidney disease.`;

export const AnalyzerForm = () => {
  const [text, setText] = useState(EXAMPLE_TEXT);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const { toast } = useToast();

  const handleAnalyze = async () => {
    if (!text.trim()) {
      toast({
        title: "Input required",
        description: "Please enter some medical text to analyze.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setHasAnalyzed(false);

    try {
      const response = await fetch("http://127.0.0.1:8000/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }

      const data: Entity[] = await response.json();
      setEntities(data);
      setHasAnalyzed(true);

      toast({
        title: "Analysis complete",
        description: `Found ${data.length} disease ${data.length === 1 ? "entity" : "entities"}.`,
      });
    } catch (error) {
      console.error("Analysis error:", error);
      toast({
        title: "Analysis failed",
        description:
          "Could not connect to the backend server. Make sure the FastAPI server is running on http://127.0.0.1:8000",
        variant: "destructive",
      });
      setEntities([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Card className="p-6 border-2 transition-all duration-300 hover:border-primary/50">
        <label className="block text-sm font-medium mb-3 text-foreground">
          Medical Text Input
        </label>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter medical text for disease entity recognition..."
          className="min-h-[200px] text-base resize-none focus-visible:ring-2 focus-visible:ring-primary transition-all"
          disabled={isLoading}
        />
        <div className="flex items-center justify-between mt-4">
          <span className="text-sm text-muted-foreground">
            {text.length} characters
          </span>
          <Button
            onClick={handleAnalyze}
            disabled={isLoading}
            size="lg"
            className="min-w-[140px] transition-all duration-300 hover:scale-105"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <FileText className="mr-2 h-4 w-4" />
                Analyze
              </>
            )}
          </Button>
        </div>
      </Card>

      {hasAnalyzed && (
        <Card className="p-6 border-2 border-accent/30 animate-in slide-in-from-bottom duration-500">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Analysis Results
            </h3>
            <span className="px-3 py-1 bg-accent/10 text-accent rounded-full text-sm font-medium">
              {entities.length} {entities.length === 1 ? "Entity" : "Entities"} Found
            </span>
          </div>

          {entities.length > 0 ? (
            <>
              <div className="mb-6 p-4 bg-muted/50 rounded-lg">
                <EntityHighlight text={text} entities={entities} />
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                  Detected Entities
                </h4>
                <div className="grid gap-2">
                  {entities.map((entity, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-card border rounded-lg transition-all duration-200 hover:border-accent/50 hover:shadow-sm"
                    >
                      <span className="font-medium text-foreground">
                        {entity.entity}
                      </span>
                      <span className="px-2 py-1 bg-accent/10 text-accent text-xs rounded font-medium">
                        {entity.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <AlertCircle className="h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">
                No disease entities detected in the text.
              </p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
