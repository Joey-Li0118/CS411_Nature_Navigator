DELIMITER // 

DROP PROCEDURE IF EXISTS ActivityReport;

Create Procedure ActivityReport(
    IN _StartDate_ DATE,
    IN _EndDate_ DATE,
    IN _BuildingName_ VARCHAR(100))
BEGIN 
    
    CASE
        WHEN _StartDate_ > _EndDate_ THEN
            SIGNAL SQLSTATE '45000' 
            SET MESSAGE_TEXT = 'Error: Start Date cannot be after End Date.';
        
        WHEN (SELECT COUNT(*) FROM UIUCBuildings WHERE BuildingName = _BuildingName_) = 0 THEN
            SIGNAL SQLSTATE '45000' 
            SET MESSAGE_TEXT = 'Error: Building not found in database.';
            
        ELSE
            BEGIN END; 
    END CASE;

    SELECT      
        nl.month AS 'Month', 
        nl.Year AS 'Year',  
        COUNT(nl.LogID) AS 'Number of Sightings'
    FROM  
        NatureLoggings nl
    JOIN UIUCBuildings b
        ON b.BuildingCode = nl.BuildingCode
    WHERE 
       b.BuildingName = _BuildingName_
       AND STR_TO_DATE(CONCAT(nl.day, ' ', nl.month, ' ', nl.year), '%e %M %Y') BETWEEN _StartDate_ AND _EndDate_
    GROUP BY      
        nl.month, nl.Year
    ORDER BY 
        nl.Year, FIELD(nl.month,
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December');

    SELECT wc.ScientificName, wc.CommonName, COUNT(nl.WildlifeId) as 'Number of Sightings', MAX(STR_TO_DATE(CONCAT(nl.day, ' ', nl.month, ' ', nl.year), '%e %M %Y')) AS 'Last Sighting'
    FROM  NatureLoggings nl
    JOIN  WildlifeClassifications wc 
    ON wc.WildlifeId = nl.WildlifeId
    JOIN UIUCBuildings b
        ON b.BuildingCode = nl.BuildingCode
    WHERE b.BuildingName = _BuildingName_
        AND STR_TO_DATE(CONCAT(nl.day, ' ', nl.month, ' ', nl.year), '%e %M %Y') BETWEEN _StartDate_ AND _EndDate_
    GROUP BY nl.WildlifeId, wc.ScientificName, wc.CommonName
    ORDER BY COUNT(nl.WildlifeId) DESC;

End // 
DELIMITER ;