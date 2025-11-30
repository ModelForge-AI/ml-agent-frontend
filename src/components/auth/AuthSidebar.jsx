import { Brain, Sparkles, Zap, BarChart3, Code2, Shield } from 'lucide-react';

export default function AuthSidebar() {
  const features = [
    {
      icon: Sparkles,
      title: "AI-Powered",
      description: "Natural language processing to understand your ML needs"
    },
    {
      icon: Zap,
      title: "Fast Training",
      description: "Train multiple models simultaneously with real-time progress"
    },
    {
      icon: BarChart3,
      title: "Auto Evaluation",
      description: "Automatic model evaluation with comprehensive metrics"
    },
    {
      icon: Code2,
      title: "Code Generation",
      description: "Get ready-to-use Python code for your trained models"
    },
    {
      icon: Shield,
      title: "Secure & Private",
      description: "Your data and models are securely stored and protected"
    }
  ];

  return (
    <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-12 flex-col justify-between relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-white/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
      </div>

      {/* Content */}
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
            <Brain className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white">ModelForge AI</h2>
        </div>

        <h3 className="text-2xl font-bold text-white mb-4">
          Build ML Models with Natural Language
        </h3>
        <p className="text-indigo-100 text-lg mb-8 leading-relaxed">
          Describe your machine learning task in plain English. Our AI assistant will 
          guide you through dataset preparation, model selection, training, and deployment.
          No coding required.
        </p>
      </div>

      {/* Features */}
      <div className="relative z-10 space-y-6">
        {features.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <div
              key={index}
              className="flex items-start gap-4 p-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 hover:bg-white/20 transition-all duration-300"
            >
              <div className="p-2 bg-white/20 rounded-lg">
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-semibold text-white mb-1">{feature.title}</h4>
                <p className="text-indigo-100 text-sm">{feature.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom stats */}
      <div className="relative z-10 flex gap-8 pt-8 border-t border-white/20">
        <div>
          <div className="text-3xl font-bold text-white">100%</div>
          <div className="text-indigo-200 text-sm">No-Code ML</div>
        </div>
        <div>
          <div className="text-3xl font-bold text-white">50+</div>
          <div className="text-indigo-200 text-sm">Pre-trained Models</div>
        </div>
        <div>
          <div className="text-3xl font-bold text-white">24/7</div>
          <div className="text-indigo-200 text-sm">AI Assistant</div>
        </div>
      </div>
    </div>
  );
}

