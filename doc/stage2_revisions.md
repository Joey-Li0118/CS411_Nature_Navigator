# Things that we addressed in the revisions:

## Under Complete and correct ER/UML diagram we had the comment:
-1: The cardinalities are incorrect in the diagram.

Our cardinaltites in the diagram were flipped for one to many relationships (the 1..1 and 0..* were next to the incorrect entities). We fixed this for Nature Loggings relationships with Users, UIUC Buildings, and Wildlife Classifications. Our UML diagram also had arrows between entities that shouldn't be present in a UML diagram, which we removed.
 
## Under Complete and correctly translated relational schema:
-1: Missing an FK from NatureLoggings to Weather Observations.

This was fixed when we added "[FK (Day, Month, Year) to WeatherObservations.[Day,Month,Year]]" to the Logical design portion of our document.

## Database Schema Normalization Process:
-4: Missing 

This was fixed when we added some more explanations in the functional dependency section. We also found that one of our tables (UIUC Buildings) was not adhering to 3NF, so we split that table up into two in order to keep the 3NF relation. 
