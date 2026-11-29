-- WWI_Warehouse: small serving tables read by the WWI_App dashboard (Phase 6).
-- Why tables, not views: the app's GraphQL connector discovers base tables only, and
-- pre-aggregating once means a page load never scans dbo.fact_sale (50M rows).
-- Each table has a NOT ENFORCED primary key so the connector exposes it as a keyed entity.
-- Dimensions are SCD type 2, so people/customers/items are grouped by their business key
-- (WWI...ID), not the surrogate key, to avoid counting one person several times.
-- Re-runnable. Run the whole script in the WWI_Warehouse query editor of each stage
-- (tables deploy through Git/pipeline empty; EXEC the procedure to fill them).

IF SCHEMA_ID('app') IS NULL EXEC('CREATE SCHEMA app');
GO

-- Clean up the first attempt (views are not discoverable by the connector).
DROP VIEW IF EXISTS app.v_kpi_summary;
DROP VIEW IF EXISTS app.v_sales_daily;
DROP VIEW IF EXISTS app.v_sales_by_state;
DROP VIEW IF EXISTS app.v_sales_by_category;
DROP VIEW IF EXISTS app.v_top_customers;
DROP VIEW IF EXISTS app.v_top_stock_items;
DROP VIEW IF EXISTS app.v_salespeople;
GO

DROP TABLE IF EXISTS app.kpi_summary;
DROP TABLE IF EXISTS app.sales_daily;
DROP TABLE IF EXISTS app.sales_by_state;
DROP TABLE IF EXISTS app.sales_by_segment;
DROP TABLE IF EXISTS app.top_customers;
DROP TABLE IF EXISTS app.top_stock_items;
DROP TABLE IF EXISTS app.salespeople;
GO

CREATE TABLE app.kpi_summary (
    KpiId         int            NOT NULL,
    Revenue       decimal(19,2)  NOT NULL,
    Profit        decimal(19,2)  NOT NULL,
    Tax           decimal(19,2)  NOT NULL,
    Units         bigint         NOT NULL,
    Orders        bigint         NOT NULL,
    Customers     bigint         NOT NULL,
    StockItems    bigint         NOT NULL,
    Salespeople   bigint         NOT NULL,
    SaleLines     bigint         NOT NULL,
    FirstSaleDate date           NOT NULL,
    LastSaleDate  date           NOT NULL,
    RefreshedAt   datetime2(0)   NOT NULL
);

CREATE TABLE app.sales_daily (
    SaleDate date           NOT NULL,
    Revenue  decimal(19,2)  NOT NULL,
    Profit   decimal(19,2)  NOT NULL,
    Units    bigint         NOT NULL,
    Orders   bigint         NOT NULL
);

CREATE TABLE app.sales_by_state (
    StateProvince  varchar(100)   NOT NULL,
    Country        varchar(60)    NOT NULL,
    SalesTerritory varchar(50)    NOT NULL,
    Revenue        decimal(19,2)  NOT NULL,
    Profit         decimal(19,2)  NOT NULL,
    Units          bigint         NOT NULL,
    Customers      bigint         NOT NULL
);

-- SegmentType = 'Category' or 'BuyingGroup'.
CREATE TABLE app.sales_by_segment (
    SegmentType varchar(20)    NOT NULL,
    Segment     varchar(50)    NOT NULL,
    Revenue     decimal(19,2)  NOT NULL,
    Profit      decimal(19,2)  NOT NULL,
    Customers   bigint         NOT NULL
);

CREATE TABLE app.top_customers (
    WWICustomerID bigint         NOT NULL,
    Customer      varchar(100)   NOT NULL,
    Category      varchar(50)    NOT NULL,
    BuyingGroup   varchar(50)    NOT NULL,
    Revenue       decimal(19,2)  NOT NULL,
    Profit        decimal(19,2)  NOT NULL,
    Orders        bigint         NOT NULL,
    RevenueRank   int            NOT NULL
);

CREATE TABLE app.top_stock_items (
    WWIStockItemID int            NOT NULL,
    StockItem      varchar(100)   NOT NULL,
    Brand          varchar(50)    NOT NULL,
    Color          varchar(20)    NOT NULL,
    IsChillerStock bit            NOT NULL,
    Units          bigint         NOT NULL,
    Revenue        decimal(19,2)  NOT NULL,
    Profit         decimal(19,2)  NOT NULL,
    UnitsRank      int            NOT NULL
);

CREATE TABLE app.salespeople (
    WWIEmployeeID int            NOT NULL,
    Employee      varchar(50)    NOT NULL,
    PreferredName varchar(50)    NOT NULL,
    Revenue       decimal(19,2)  NOT NULL,
    Profit        decimal(19,2)  NOT NULL,
    Orders        bigint         NOT NULL,
    Customers     bigint         NOT NULL,
    RevenueRank   int            NOT NULL
);
GO

ALTER TABLE app.kpi_summary      ADD CONSTRAINT PK_kpi_summary      PRIMARY KEY NONCLUSTERED (KpiId) NOT ENFORCED;
ALTER TABLE app.sales_daily      ADD CONSTRAINT PK_sales_daily      PRIMARY KEY NONCLUSTERED (SaleDate) NOT ENFORCED;
ALTER TABLE app.sales_by_state   ADD CONSTRAINT PK_sales_by_state   PRIMARY KEY NONCLUSTERED (StateProvince) NOT ENFORCED;
ALTER TABLE app.sales_by_segment ADD CONSTRAINT PK_sales_by_segment PRIMARY KEY NONCLUSTERED (SegmentType, Segment) NOT ENFORCED;
ALTER TABLE app.top_customers    ADD CONSTRAINT PK_top_customers    PRIMARY KEY NONCLUSTERED (WWICustomerID) NOT ENFORCED;
ALTER TABLE app.top_stock_items  ADD CONSTRAINT PK_top_stock_items  PRIMARY KEY NONCLUSTERED (WWIStockItemID) NOT ENFORCED;
ALTER TABLE app.salespeople      ADD CONSTRAINT PK_salespeople      PRIMARY KEY NONCLUSTERED (WWIEmployeeID) NOT ENFORCED;
GO

-- Rebuilds every serving table from dbo. Run on demand only (no schedule, by design).
CREATE OR ALTER PROCEDURE app.usp_refresh_serving_tables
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

EXEC app.usp_refresh_serving_tables;
GO

-- Check: row counts per table (expect 1 / 335 / ~49 / a few / 10 / 15 / ~10).
SELECT 'kpi_summary' AS table_name, COUNT(*) AS row_count FROM app.kpi_summary
UNION ALL SELECT 'sales_daily',      COUNT(*) FROM app.sales_daily
UNION ALL SELECT 'sales_by_state',   COUNT(*) FROM app.sales_by_state
UNION ALL SELECT 'sales_by_segment', COUNT(*) FROM app.sales_by_segment
UNION ALL SELECT 'top_customers',    COUNT(*) FROM app.top_customers
UNION ALL SELECT 'top_stock_items',  COUNT(*) FROM app.top_stock_items
UNION ALL SELECT 'salespeople',      COUNT(*) FROM app.salespeople;
