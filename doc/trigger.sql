DELIMITER //

CREATE TRIGGER NullLogTrigger
BEFORE INSERT ON NatureLoggings
FOR EACH ROW
BEGIN

    IF NEW.TimeObserved IS NULL THEN
        SET NEW.TimeObserved = CONVERT_TZ(CURRENT_TIME(), 'UTC', 'America/Chicago');
    END IF;

    IF NEW.Description IS NULL THEN
        SET NEW.Description = 'Lorem Ipsum...Description To Be Added';
    END IF;

    IF NEW.Year IS NULL THEN
        SET NEW.Year = YEAR(CURRENT_DATE());
    END IF;

    IF NEW.Month IS NULL THEN
        SET NEW.Month = MONTHNAME(CURRENT_DATE());
    END IF;

    IF NEW.Day IS NULL THEN
        SET NEW.Day = DAY(CURRENT_DATE());
    END IF;

END//

DELIMITER ;
