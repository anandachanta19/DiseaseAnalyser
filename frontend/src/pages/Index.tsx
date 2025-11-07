import { AnalyzerForm } from "@/components/AnalyzerForm";
import { Activity } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <header className="text-center mb-12 animate-in fade-in slide-in-from-top duration-700">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-2xl mb-4">
            <Activity className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-3 tracking-tight">
            Disease Analyzer
          </h1>
        </header>

        {/* Main Content */}
        <main>
          <AnalyzerForm />
        </main>

        {/* Footer Info */}
        <footer className="mt-12 p-6 bg-card border rounded-xl animate-in fade-in duration-700 delay-200">
          <h3 className="font-semibold text-foreground mb-3 flex items-center">
            <Activity className="h-4 w-4 mr-2 text-primary" />
            About This Tool
          </h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              This application uses a BioBERT model fine-tuned on the NCBI
              Disease corpus for identifying disease entities in biomedical
              text.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Index;
