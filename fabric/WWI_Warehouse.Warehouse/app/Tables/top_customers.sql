CREATE TABLE [app].[top_customers] (
    [WWICustomerID] BIGINT          NOT NULL,
    [Customer]      VARCHAR (100)   NOT NULL,
    [Category]      VARCHAR (50)    NOT NULL,
    [BuyingGroup]   VARCHAR (50)    NOT NULL,
    [Revenue]       DECIMAL (19, 2) NOT NULL,
    [Profit]        DECIMAL (19, 2) NOT NULL,
    [Orders]        BIGINT          NOT NULL,
    [RevenueRank]   INT             NOT NULL
);


GO

ALTER TABLE [app].[top_customers]
    ADD CONSTRAINT [PK_top_customers] PRIMARY KEY NONCLUSTERED ([WWICustomerID] ASC) NOT ENFORCED;


GO