/**
 * Math Arena syllabus — grade → topic → module.
 *
 * Source: "Master Document For Math" (Topics + Module Name columns per grade tab).
 * Shared so the Question Bank and the Mock Test topic picker always offer the
 * same tree; edit it here and both pages follow.
 */

export interface GradeTopic {
  name: string
  modules: string[]
}

export interface GradeSyllabus {
  grade: string
  label: string
  topics: GradeTopic[]
}

/** Source: "Master Document For Math" — Topics + Module Name columns per grade tab. */
export const GRADE_SYLLABUS: GradeSyllabus[] = [
  { grade: '1', label: 'Grade 1', topics: [
    { name: 'Number and Operations in Base Ten', modules: ['Number Recognition', 'Counting', 'Place Value', 'Number Comparison', 'Decompose (Expanded Form)', 'Ordinal Numbers'] },
    { name: 'Operations and Algebraic Thinking', modules: ['Addition and Subtraction without regrouping', 'Two-Digit Addition and Subtraction (With Regrouping)', 'Inverse Operations', 'Commutative Property', 'Multiplication'] },
    { name: 'Measurement', modules: ['Introduction to Length Measurement', 'Introduction to Weight Measurement', 'Introduction to Time', 'Introduction to the Calendar', 'Introduction to Money'] },
    { name: 'Geometry', modules: ['Spatial Sense (Position and Direction)', 'Shapes and Properties', 'Symmetry', 'Patterns'] },
    { name: 'Data Handling', modules: ['Data Handling'] },
  ] },
  { grade: '2', label: 'Grade 2', topics: [
    { name: 'Number and Operations in Base Ten', modules: ['Numbers 100 to 200', 'Recognizing Patterns in Hundreds (Skip Counting)', 'Numbers up to 999', 'Round Off 3-Digit Numbers'] },
    { name: 'Operations and Algebraic Thinking', modules: ['Introduction to Addition', 'Introduction to Subtraction', 'Inverse Operations', 'Word Problems', 'Introduction to the Commutative and Associative Property', 'Multiplication', 'Division'] },
    { name: 'Geometry', modules: ['Shapes and Attributes', 'Basics of Fractions'] },
    { name: 'Measurement', modules: ['Measurement', 'Analog and Digital Clock', 'Money'] },
    { name: 'Data Handling', modules: ['Data Handling'] },
  ] },
  { grade: '3', label: 'Grade 3', topics: [
    { name: 'Number Sense & Numeration', modules: ['Number Representation', 'Number Comparison', 'Odd and Even Numbers', 'Place Value', 'Place Value Operations', 'Counting', 'Backward/Reverse Counting', 'Rounding'] },
    { name: 'Addition & Subtraction', modules: ['Mental Arithmetic', 'Mental Arithmetic (Advanced)', 'Formal Methods', 'Estimation', 'Inverse Operations'] },
    { name: 'Multiplication & Division', modules: ['Multiplication Facts', 'Division Facts', 'Multiplication Strategies', 'Division Strategies', 'Real-World Problems'] },
    { name: 'Fractions and Decimals', modules: ['Fractions', 'Decimals', 'Fractions in Practical Use'] },
    { name: 'Geometry & Measurement', modules: ['Introduction to Geometry', 'Measurement', 'Angles and Symmetry', 'Area and 3D Shapes', 'Time, Mass, and Capacity'] },
    { name: 'Patterning & Algebra', modules: ['Numeric Patterns', 'Geometric Patterns', 'Equations and Equality'] },
    { name: 'Probability & Chance', modules: ['Chance and Variation'] },
    { name: 'Data Management & Statistics', modules: ['Grid and Data Representation', 'Graphing', 'Data Problems'] },
  ] },
  { grade: '4', label: 'Grade 4', topics: [
    { name: 'Numbers and Operations', modules: ['Understanding Place Value and Multi-digit Numbers', 'Comparing Numbers Based on Place Value', 'Rounding', 'Operations on Multidigit Numbers', 'Introduction to PEMDAS', 'Factors and Multiples', 'Divisibility'] },
    { name: 'Fractions and Decimals', modules: ['Introduction to Fractions', 'Introduction to Decimals'] },
    { name: 'Measurement', modules: ['Units of Measurement, Conversion of Units', 'Weight', 'Time', 'Temperature'] },
    { name: 'Geometry', modules: ['Properties and Symmetry of 2D Shapes', 'Understanding and Measuring Area', '3D Shapes and Properties', 'Symmetry and Tessellation', 'Introduction to the Coordinate Plane'] },
    { name: 'Patterns and Operations', modules: ['Identifying and Describing Number Patterns Using a Rule'] },
    { name: 'Probability', modules: ['Probability Games'] },
    { name: 'Data and Statistics', modules: ['Data Collection and Organization'] },
  ] },
  { grade: '5', label: 'Grade 5', topics: [
    { name: 'Numbers and Operations', modules: ['Place Value: Understanding Numbers up to 1,000,000', 'Addition and Subtraction', 'Multiplication and Division', 'Introduction to Factors and Multiples', 'Methods for Finding LCM and GCD', 'Operation on Fractions', 'Decimals on the Number Line', 'Operations with Decimals', 'Fractions and Decimals', 'Expanded PEMDAS/BODMAS/GEMDAS'] },
    { name: 'Algebra and Patterns', modules: ['Patterns', 'Algebraic Expressions', 'Patterns and Relationships'] },
    { name: 'Measurement', modules: ['Conversions of Measurement Units', 'Time Measurement', 'Area and Perimeter of Rectangles', 'Surface Area of Rectangular Prisms', 'Volume of Rectangular Prisms'] },
    { name: 'Geometry', modules: ['Classifying Two-Dimensional Shapes', 'Coordinate Geometry', 'Geometric Patterns', 'Geometric Transformations', 'Angles and Measurement'] },
    { name: 'Statistics', modules: ['Mean, Median, Mode, and Range', 'Simple Events and Probability'] },
  ] },
  { grade: '6', label: 'Grade 6', topics: [
    { name: 'Number System', modules: ['Introduction to Integers and their Representation', 'Absolute Value', 'Operations with Integers', 'Rational Numbers', 'Introduction to Percentages'] },
    { name: 'Ratios and Proportional Relationships', modules: ['Understanding Ratios, Unit Rates, Proportional Reasoning'] },
    { name: 'Expressions and Equations', modules: ['Expressions and Variables', 'Equations'] },
    { name: 'Geometry', modules: ['Basic Geometrical Shapes', 'Polygons', 'Perimeter and Area', 'Circles', 'Symmetry'] },
    { name: 'Statistics and Probability', modules: ['Data', 'Probability'] },
  ] },
  { grade: '7', label: 'Grade 7', topics: [
    { name: 'Ratio and Proportions', modules: ['Unit Rates', 'Proportional Relationships', 'Ratios and Proportions', 'Financial Proportions and Literacy'] },
    { name: 'Number System', modules: ['Introduction to Rational Numbers', 'Addition & Subtraction', 'Multiplication & Division', 'Properties of Operations', 'Advanced Applications', 'Decimal Representation'] },
    { name: 'Expressions & Equations', modules: ['Expressions & Equations'] },
    { name: 'Geometry', modules: ['Scale Drawings', 'Angles and Triangles', 'Area of Circles', 'Area of Polygons', 'Area, Surface Area, and Volume'] },
    { name: 'Statistics', modules: ['Measures of Center', 'Measures of Variability', 'Comparative Inferences'] },
    { name: 'Probability', modules: ['Probability of Simple Events', 'Compound Probability (Dependent Events)', 'Real-World Applications'] },
  ] },
  { grade: '8', label: 'Grade 8', topics: [
    { name: 'The Number System', modules: ['Rational Numbers and Irrational Numbers', 'Squares and Cubes', 'More on Rational and Irrational Numbers'] },
    { name: 'Exponents', modules: ['Introduction to Exponents', 'Laws of Exponents', 'Application of Exponents', 'Scientific Notations', 'Linear Equations', 'Solving Inequalities', 'Systems of Equations'] },
    { name: 'Functions', modules: ['Introduction to Functions', 'Linear Functions', 'Modeling Relationships', 'Nonlinear Functions'] },
    { name: 'Geometry', modules: ['Transformations', 'Dilations and Similarity', 'Properties of Congruence and Similarity', 'Understanding Quadrilaterals', 'Pythagorean Theorem', 'Surface Area and Volume'] },
    { name: 'Statistics and Probability', modules: ['Scatter Plots and Patterns', 'Two-Way Tables and Categorical Data', 'Probability', 'Data Representation'] },
  ] },
  // Grade 9 & 10's sheet tab has no separate Module Name column (modules below are its
  // Lesson Titles, grouped under Topics). A few lessons look placed under the "wrong"
  // topic in the source sheet itself (e.g. a Factorization lesson sits under "Co-ordinate
  // Plane", a Coordinate Geometry lesson sits under "Angles and Polygons") — that's the
  // sheet's own row grouping, not a parsing issue here, so it's worth a pass in the sheet.
  { grade: '9-10', label: 'Grade 9 & 10', topics: [
    { name: 'Rational and Irrational Numbers', modules: ['Real Numbers', 'Rational & Irrational Numbers on Number Line', 'Decimal Expansion of Real Numbers', 'Operations on Rational Numbers', 'Operations on Irrational Numbers'] },
    { name: 'Polynomials', modules: ['Laws of Exponents', 'Polynomials in One Variable'] },
    { name: 'Factorization', modules: ['Roots / Zeroes of a Polynomial', 'Remainder Theorem & Factor Theorem', 'Factorization of Polynomials'] },
    { name: 'Co-ordinate Plane', modules: ['Factorization of Quadratic Trinomials'] },
    { name: 'Equations and Inequalities', modules: ['Factorization using Algebraic Identities'] },
    { name: 'Angles and Polygons', modules: ['Introduction to Coordinate Geometry'] },
    { name: 'Triangles', modules: ['Linear Equations in Two Variables (Advanced Teaching Version)', 'Types of Angles (Angles in Polygons Unit)', 'Angles in a Triangle', 'Similarity and Congruence', 'Congruence and its Properties', 'Miscellaneous Problems on Congruence'] },
    { name: 'Geometry and Circles', modules: ['Some Properties of Triangles', 'Inequalities of Triangles', 'Introduction to Euclid’s Geometry', 'Types of Quadrilaterals', 'Properties of Parallelograms', 'Proof related to Properties of Quadrilaterals', 'Midpoint Theorem', 'Theorems on Parallelograms & Triangles between Parallel Lines', 'Problems on Area of Parallelograms & Triangles', 'Theorems related to Angles in a Circle', 'Theorems related to Chords in a Circle'] },
    { name: 'Measurement', modules: ['Theorems related to Arc in a Circle', 'Cyclic Quadrilateral', 'Introduction to Heron’s Formula', 'Application of Heron’s Formula in Real Life', 'Curved Surface Area & Total Surface Area of Cone', 'Surface Area of Sphere and Hemisphere', 'Problems on Surface Area of Solid Figures', 'Volume of Cylinder and Cone'] },
    { name: 'Data and Graphs', modules: ['Volume of Sphere and Hemisphere', 'Problems on Volume of Solid Figures', 'Graphical Representation of Data', 'Interpret the Graphical Representation of Data'] },
    { name: 'Probability', modules: ['Experimental Probability'] },
  ] },
]
