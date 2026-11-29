CREATE TABLE [app].[salespeople] (
    [WWIEmployeeID] INT             NOT NULL,
    [Employee]      VARCHAR (50)    NOT NULL,
    [PreferredName] VARCHAR (50)    NOT NULL,
    [Revenue]       DECIMAL (19, 2) NOT NULL,
    [Profit]        DECIMAL (19, 2) NOT NULL,
    [Orders]        BIGINT          NOT NULL,
    [Customers]     BIGINT          NOT NULL,
    [RevenueRank]   INT             NOT NULL
);


GO

ALTER TABLE [app].[salespeople]
    ADD CONSTRAINT [PK_salespeople] PRIMARY KEY NONCLUSTERED ([WWIEmployeeID] ASC) NOT ENFORCED;


GO