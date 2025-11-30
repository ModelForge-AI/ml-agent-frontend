import { Code2, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

export default function TrainingPlan({ trainingParams, onStart, onCancel }) {
  const getModelCode = (modelType) => {
    const modelImports = {
      'random_forest': 'from sklearn.ensemble import RandomForestClassifier',
      'logistic_regression': 'from sklearn.linear_model import LogisticRegression',
      'xgboost': 'from xgboost import XGBClassifier',
      'decision_tree': 'from sklearn.tree import DecisionTreeClassifier',
      'gradient_boosting': 'from sklearn.ensemble import GradientBoostingClassifier'
    };
    
    const modelInits = {
      'random_forest': 'model = RandomForestClassifier(n_estimators=100, random_state=42)',
      'logistic_regression': 'model = LogisticRegression(random_state=42, max_iter=1000)',
      'xgboost': 'model = XGBClassifier(n_estimators=100, random_state=42)',
      'decision_tree': 'model = DecisionTreeClassifier(random_state=42)',
      'gradient_boosting': 'model = GradientBoostingClassifier(n_estimators=100, random_state=42)'
    };
    
    const importStmt = modelImports[modelType] || 'from sklearn.ensemble import RandomForestClassifier';
    const initStmt = modelInits[modelType] || 'model = RandomForestClassifier(n_estimators=100, random_state=42)';
    
    return `${importStmt}

${initStmt}
model.fit(X_train, y_train)

print("Model trained successfully!")`;
  };

  const steps = [
    {
      id: 'loading_data',
      title: 'Load Dataset',
      description: `Load the dataset from ${trainingParams?.dataset_id || 'uploaded file'}`,
      code: `import pandas as pd
df = pd.read_csv('dataset.csv')
print(f"Loaded {len(df)} rows, {len(df.columns)} columns")`
    },
    {
      id: 'preprocessing',
      title: 'Data Preprocessing',
      description: 'Clean data, handle missing values, encode categorical variables',
      code: `# Handle missing values
df = df.fillna(df.mean())  # For numeric columns

# Encode categorical variables
from sklearn.preprocessing import LabelEncoder
le = LabelEncoder()
df['categorical_column'] = le.fit_transform(df['categorical_column'])`
    },
    {
      id: 'splitting_data',
      title: 'Split Data',
      description: `Split dataset into training (${(1 - (trainingParams?.test_size || 0.2)) * 100}%) and testing (${(trainingParams?.test_size || 0.2) * 100}%) sets`,
      code: `from sklearn.model_selection import train_test_split

X = df.drop('target_column', axis=1)
y = df['target_column']

X_train, X_test, y_train, y_test = train_test_split(
    X, y, 
    test_size=${trainingParams?.test_size || 0.2}, 
    random_state=${trainingParams?.random_state || 42}
)`
    },
    {
      id: 'training',
      title: `Train ${trainingParams?.model_type?.replace('_', ' ').toUpperCase() || 'Model'}`,
      description: `Train the ${trainingParams?.model_type?.replace('_', ' ') || 'model'} on training data`,
      code: getModelCode(trainingParams?.model_type)
    },
    {
      id: 'evaluating',
      title: 'Evaluate Model',
      description: 'Calculate accuracy, precision, recall, and other metrics',
      code: `from sklearn.metrics import accuracy_score, classification_report

y_pred = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)

print(f"Accuracy: {accuracy:.4f}")
print(classification_report(y_test, y_pred))`
    },
    {
      id: 'generating_code',
      title: 'Generate Code',
      description: 'Create reusable training and prediction code',
      code: `# Training code will be generated
# Prediction code will be generated
# Both will be saved with the model`
    },
    {
      id: 'saving_model',
      title: 'Save Model',
      description: 'Save trained model for future predictions',
      code: `import pickle

with open('model.pkl', 'wb') as f:
    pickle.dump(model, f)

print("Model saved successfully!")`
    }
  ];

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3 mb-6">
        <Sparkles className="w-6 h-6 text-primary" />
        <h3 className="text-xl font-bold">AI Agent Execution Plan</h3>
      </div>

      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-gray-700">
          The AI agent will execute the following steps automatically. You can see what code will be run and modify it if needed.
        </p>
      </div>

      {/* Steps */}
      <div className="space-y-4 mb-6">
        {steps.map((step, idx) => (
          <div key={step.id} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                {idx + 1}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="font-semibold text-gray-900">{step.title}</h4>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
                <p className="text-sm text-gray-600 mb-3">{step.description}</p>
                <div className="bg-gray-900 rounded p-3 overflow-x-auto">
                  <pre className="text-xs text-gray-100 m-0">
                    <code>{step.code}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={onStart}
          className="flex-1 btn-primary flex items-center justify-center gap-2"
        >
          <Code2 className="w-5 h-5" />
          Start Training
        </button>
        {onCancel && (
          <button
            onClick={onCancel}
            className="btn-secondary"
          >
            Cancel
          </button>
        )}
      </div>

      <p className="text-xs text-gray-500 mt-4 text-center">
        💡 You'll see the actual code being executed in real-time during training
      </p>
    </div>
  );
}

