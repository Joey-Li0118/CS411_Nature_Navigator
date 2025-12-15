DELIMITER //

CREATE PROCEDURE RunColdSnapUpdate()
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL; 
    END;

    START TRANSACTION;

    SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;

    UPDATE NatureLoggings
    SET Description = CONCAT('[Cold Snap] ', Description)
    WHERE LogId IN (
        SELECT * FROM (
            SELECT nl.LogId
            FROM NatureLoggings nl
            JOIN WeatherObservations w 
              ON nl.YEAR = w.Year AND nl.Month = w.Month AND nl.DAY = w.Day
            WHERE w.LowTemperature_F < 32.0
        ) AS sub
    )
    AND Description NOT LIKE '%[Cold Snap]%';

    SELECT 
        u.UserName,
        u.Email,
        COUNT(nl.LogId) AS ExtremeWeatherSightings,
        MAX(w.LowTemperature_F) AS WarmestTempEncountered,
        MIN(w.LowTemperature_F) AS ColdestTempEncountered
    FROM Users u
    JOIN NatureLoggings nl ON u.UserId = nl.UserId
    JOIN WeatherObservations w 
        ON nl.YEAR = w.Year AND nl.Month = w.Month AND nl.DAY = w.Day
    WHERE w.LowTemperature_F < 32.0
    GROUP BY u.UserId, u.UserName, u.Email
    HAVING COUNT(nl.LogId) >= 1
    ORDER BY ExtremeWeatherSightings DESC;

    COMMIT;

END//

DELIMITER ;