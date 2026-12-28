class ApiFeatures {
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  filter() {
    // Only the filters the app actually offers, and only scalars or a single level of
    // gt/gte/lt/lte. Anything else in the query string is ignored, so operators such as
    // $where or $regex can never reach Mongo from a URL.
    const allowedFields = ["category", "price", "name", "slug"];
    const allowedOperators = ["gt", "gte", "lt", "lte"];
    const filter = {};

    Object.keys(this.queryString || {}).forEach((field) => {
      if (!allowedFields.includes(field)) return;

      const value = this.queryString[field];
      if (typeof value === "string" || typeof value === "number") {
        filter[field] = value;
        return;
      }
      if (value && typeof value === "object" && !Array.isArray(value)) {
        const operators = {};
        Object.keys(value).forEach((operator) => {
          if (allowedOperators.includes(operator)) operators[`$${operator}`] = value[operator];
        });
        if (Object.keys(operators).length) filter[field] = operators;
      }
    });

    this.query = this.query.find(filter);
    return this;
  }

  search() {
    const term = typeof this.queryString?.search === "string" ? this.queryString.search.trim() : "";

    if (term) {
      // escape regex characters so a search like "(book)" cannot break the query
      const escaped = term.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      this.query = this.query.find({ name: { $regex: escaped, $options: "i" } });
    }
    return this;
  }

  sort() {
    if (this.queryString.sort) {
      this.query = this.query.sort(this.queryString.sort.split(",").join(" "));
    } else {
      this.query = this.query.sort("-createdAt");
    }
    return this;
  }

  fields() {
    if (this.queryString.fields) {
      this.query = this.query.select(this.queryString.fields.split(",").join(" "));
    } else {
      this.query = this.query.select("-__v");
    }
    return this;
  }

  pagination() {
    const page = Math.max(1, Number(this.queryString.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(this.queryString.limit) || 10));
    this.query = this.query.skip((page - 1) * limit).limit(limit);
    this.page = page;
    this.limit = limit;
    return this;
  }

  // Hide fields that must never reach the client (isDeleted, password, reset codes...)
  static filterFields(data, hidden = ["isDeleted", "__v"]) {
    const plain = Array.isArray(data) ? data : [data];
    const cleaned = plain.map((item) => {
      const obj = typeof item.toObject === "function" ? item.toObject() : { ...item };
      hidden.forEach((field) => delete obj[field]);
      return obj;
    });
    return Array.isArray(data) ? cleaned : cleaned[0];
  }
}

module.exports = ApiFeatures;
