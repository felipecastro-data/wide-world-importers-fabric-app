-- Rebuilds every serving table from dbo. Run on demand only (no schedule, by design).
CREATE   PROCEDURE app.usp_refresh_serving_tables
AS
BEGIN
    DELETE FROM app.kpi_summary;
    INSERT INTO app.kpi_summary
    SELECT
        1,
        SUM(f.TotalExcludingTax),
        SUM(f.Profit),
        SUM(f.TaxAmount),
        SUM(CAST(f.Quantity AS bigint)),
        COUNT_BIG(DISTINCT f.WWIInvoiceID),
        (SELECT COUNT_BIG(DISTINCT cu.WWICustomerID) FROM dbo.dimension_customer AS cu
          WHERE cu.CustomerKey IN (SELECT DISTINCT CustomerKey FROM dbo.fact_sale) AND cu.CustomerKey <> 0),
        (SELECT COUNT_BIG(DISTINCT si.WWIStockItemID) FROM dbo.dimension_stock_item AS si
          WHERE si.StockItemKey IN (SELECT DISTINCT StockItemKey FROM dbo.fact_sale) AND si.StockItemKey <> 0),
        (SELECT COUNT_BIG(DISTINCT e.WWIEmployeeID) FROM dbo.dimension_employee AS e
          WHERE e.EmployeeKey IN (SELECT DISTINCT SalespersonKey FROM dbo.fact_sale) AND e.EmployeeKey <> 0),
        COUNT_BIG(*),
        CAST(MIN(f.InvoiceDateKey) AS date),
        CAST(MAX(f.InvoiceDateKey) AS date),
        CAST(SYSUTCDATETIME() AS datetime2(0))
    FROM dbo.fact_sale AS f;

    DELETE FROM app.sales_daily;
    INSERT INTO app.sales_daily
    SELECT
        CAST(f.InvoiceDateKey AS date),
        SUM(f.TotalExcludingTax),
        SUM(f.Profit),
        SUM(CAST(f.Quantity AS bigint)),
        COUNT_BIG(DISTINCT f.WWIInvoiceID)
    FROM dbo.fact_sale AS f
    GROUP BY CAST(f.InvoiceDateKey AS date);

    DELETE FROM app.sales_by_state;
    INSERT INTO app.sales_by_state
    SELECT
        c.StateProvince,
        MAX(c.Country),
        MAX(c.SalesTerritory),
        SUM(f.TotalExcludingTax),
        SUM(f.Profit),
        SUM(CAST(f.Quantity AS bigint)),
        COUNT_BIG(DISTINCT cu.WWICustomerID)
    FROM dbo.fact_sale AS f
    JOIN dbo.dimension_city     AS c  ON c.CityKey      = f.CityKey
    JOIN dbo.dimension_customer AS cu ON cu.CustomerKey = f.CustomerKey
    GROUP BY c.StateProvince;

    DELETE FROM app.sales_by_segment;
    INSERT INTO app.sales_by_segment
    SELECT 'Category', cu.Category,
           SUM(f.TotalExcludingTax), SUM(f.Profit), COUNT_BIG(DISTINCT cu.WWICustomerID)
    FROM dbo.fact_sale AS f
    JOIN dbo.dimension_customer AS cu ON cu.CustomerKey = f.CustomerKey
    GROUP BY cu.Category
    UNION ALL
    SELECT 'BuyingGroup', cu.BuyingGroup,
           SUM(f.TotalExcludingTax), SUM(f.Profit), COUNT_BIG(DISTINCT cu.WWICustomerID)
    FROM dbo.fact_sale AS f
    JOIN dbo.dimension_customer AS cu ON cu.CustomerKey = f.CustomerKey
    GROUP BY cu.BuyingGroup;

    DELETE FROM app.top_customers;
    INSERT INTO app.top_customers
    SELECT WWICustomerID, Customer, Category, BuyingGroup, Revenue, Profit, Orders, RevenueRank
    FROM (
        SELECT
            cu.WWICustomerID,
            MAX(cu.Customer)    AS Customer,
            MAX(cu.Category)    AS Category,
            MAX(cu.BuyingGroup) AS BuyingGroup,
            SUM(f.TotalExcludingTax)           AS Revenue,
            SUM(f.Profit)                      AS Profit,
            COUNT_BIG(DISTINCT f.WWIInvoiceID) AS Orders,
            CAST(ROW_NUMBER() OVER (ORDER BY SUM(f.TotalExcludingTax) DESC) AS int) AS RevenueRank
        FROM dbo.fact_sale AS f
        JOIN dbo.dimension_customer AS cu ON cu.CustomerKey = f.CustomerKey
        WHERE f.CustomerKey <> 0
        GROUP BY cu.WWICustomerID
    ) AS ranked
    WHERE RevenueRank <= 10;

    DELETE FROM app.top_stock_items;
    INSERT INTO app.top_stock_items
    SELECT WWIStockItemID, StockItem, Brand, Color, IsChillerStock, Units, Revenue, Profit, UnitsRank
    FROM (
        SELECT
            si.WWIStockItemID,
            MAX(si.StockItem) AS StockItem,
            MAX(si.Brand)     AS Brand,
            MAX(si.Color)     AS Color,
            CAST(MAX(CAST(si.IsChillerStock AS int)) AS bit) AS IsChillerStock,
            SUM(CAST(f.Quantity AS bigint))    AS Units,
            SUM(f.TotalExcludingTax)           AS Revenue,
            SUM(f.Profit)                      AS Profit,
            CAST(ROW_NUMBER() OVER (ORDER BY SUM(CAST(f.Quantity AS bigint)) DESC) AS int) AS UnitsRank
        FROM dbo.fact_sale AS f
        JOIN dbo.dimension_stock_item AS si ON si.StockItemKey = f.StockItemKey
        WHERE f.StockItemKey <> 0
        GROUP BY si.WWIStockItemID
    ) AS ranked
    WHERE UnitsRank <= 15;

    DELETE FROM app.salespeople;
    INSERT INTO app.salespeople
    SELECT
        e.WWIEmployeeID,
        MAX(e.Employee),
        MAX(e.PreferredName),
        SUM(f.TotalExcludingTax),
        SUM(f.Profit),
        COUNT_BIG(DISTINCT f.WWIInvoiceID),
        COUNT_BIG(DISTINCT f.CustomerKey),
        CAST(ROW_NUMBER() OVER (ORDER BY SUM(f.TotalExcludingTax) DESC) AS int)
    FROM dbo.fact_sale AS f
    JOIN dbo.dimension_employee AS e ON e.EmployeeKey = f.SalespersonKey
    WHERE f.SalespersonKey <> 0
    GROUP BY e.WWIEmployeeID;
END;

GO